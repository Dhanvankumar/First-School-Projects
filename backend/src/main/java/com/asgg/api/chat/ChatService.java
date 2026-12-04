package com.asgg.api.chat;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import com.anthropic.core.http.StreamResponse;
import com.anthropic.errors.AnthropicServiceException;
import com.anthropic.errors.AnthropicException;
import com.anthropic.models.beta.messages.BetaCacheControlEphemeral;
import com.anthropic.models.beta.messages.BetaOutputConfig;
import com.anthropic.models.beta.messages.BetaRawMessageStreamEvent;
import com.anthropic.models.beta.messages.BetaStopReason;
import com.anthropic.models.beta.messages.BetaTextBlockParam;
import com.anthropic.models.beta.messages.MessageCreateParams;
import com.asgg.api.common.ApiException;
import com.asgg.api.config.AppProperties;
import jakarta.annotation.PreDestroy;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Consumer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

/** Ganga Guide: Claude, grounded in the site's own facts. The API key never leaves the server. */
@Service
public class ChatService {

    private static final Logger log = LoggerFactory.getLogger(ChatService.class);
    private static final String REFUSAL_REPLY =
            "Maaf kijiye, main is sawaal mein madad nahi kar sakta. Aap courses ya classes ke baare mein pooch sakte hain.";
    private static final String EMPTY_REPLY = "Sorry, I could not generate a reply. Please try again.";

    private final AppProperties.Chat config;
    private final String systemPrompt;
    private final AnthropicClient client;

    public ChatService(AppProperties properties) throws IOException {
        this.config = properties.chat();
        try (InputStream in = new ClassPathResource("prompts/ganga-guide-system.md").getInputStream()) {
            this.systemPrompt = new String(in.readAllBytes(), StandardCharsets.UTF_8).strip();
        }
        String apiKey = config.apiKey();
        this.client = apiKey == null || apiKey.isBlank() ? null
                : AnthropicOkHttpClient.builder().apiKey(apiKey).build();
        if (client == null) log.warn("ANTHROPIC_API_KEY is not set: /api/v1/chat will answer 503.");
    }

    public record ChatTurn(String role, String text) {}

    /** Validates the conversation and opens the model stream. */
    public StreamResponse<BetaRawMessageStreamEvent> open(List<ChatTurn> turns) {
        if (client == null) throw ApiException.unavailable("The assistant is not configured.");
        List<ChatTurn> conversation = normalise(turns);

        MessageCreateParams.Builder params = MessageCreateParams.builder()
                .model(config.model())
                .maxTokens(8000L)
                // Short website answers: low effort keeps replies fast and cheap.
                .outputConfig(BetaOutputConfig.builder().effort(BetaOutputConfig.Effort.LOW).build())
                // If Claude declines on safety grounds, the API retries on a fallback model.
                .addBeta("server-side-fallback-2026-07-01")
                .fallbacksDefault()
                .systemOfBetaTextBlockParams(List.of(BetaTextBlockParam.builder()
                        .text(systemPrompt)
                        .cacheControl(BetaCacheControlEphemeral.builder().build())
                        .build()));
        for (ChatTurn turn : conversation) {
            if ("user".equals(turn.role())) params.addUserMessage(turn.text());
            else params.addAssistantMessage(turn.text());
        }

        try {
            return client.beta().messages().createStreaming(params.build());
        } catch (AnthropicServiceException e) {
            log.error("Claude API error {}: {}", e.statusCode(), e.getMessage());
            throw ApiException.unavailableUpstream();
        } catch (AnthropicException e) {
            log.error("Claude API unreachable: {}", e.getMessage());
            throw ApiException.unavailableUpstream();
        }
    }

    /** Sends each text delta to the consumer; falls back to a canned reply if none arrive. */
    public void forEachText(StreamResponse<BetaRawMessageStreamEvent> stream, Consumer<String> consumer) {
        AtomicBoolean wroteText = new AtomicBoolean(false);
        AtomicReference<BetaStopReason> stopReason = new AtomicReference<>();
        try {
            stream.stream().forEach(event -> {
                event.contentBlockDelta().flatMap(delta -> delta.delta().text()).ifPresent(text -> {
                    wroteText.set(true);
                    consumer.accept(text.text());
                });
                event.messageDelta().flatMap(delta -> delta.delta().stopReason()).ifPresent(stopReason::set);
            });
        } catch (AnthropicException e) {
            log.error("Claude stream failed: {}", e.getMessage());
        }
        if (!wroteText.get()) {
            consumer.accept(BetaStopReason.REFUSAL.equals(stopReason.get()) ? REFUSAL_REPLY : EMPTY_REPLY);
        }
    }

    private List<ChatTurn> normalise(List<ChatTurn> turns) {
        List<ChatTurn> cleaned = new ArrayList<>();
        for (ChatTurn turn : turns) {
            if (turn == null || turn.text() == null || turn.text().isBlank()) continue;
            if (!"user".equals(turn.role()) && !"assistant".equals(turn.role())) continue;
            String text = turn.text().strip();
            if (text.length() > config.maxMessageChars()) text = text.substring(0, config.maxMessageChars());
            cleaned.add(new ChatTurn(turn.role(), text));
        }
        List<ChatTurn> recent = new ArrayList<>(
                cleaned.subList(Math.max(0, cleaned.size() - config.maxHistory()), cleaned.size()));
        // The conversation must start with the visitor and end with their newest message.
        while (!recent.isEmpty() && !"user".equals(recent.getFirst().role())) recent.removeFirst();
        if (recent.isEmpty() || !"user".equals(recent.getLast().role())) {
            throw ApiException.invalid("Send at least one visitor message, ending with the visitor's question.");
        }
        return recent;
    }

    @PreDestroy
    void close() {
        if (client != null) client.close();
    }
}
