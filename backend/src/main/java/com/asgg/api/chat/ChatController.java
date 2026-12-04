package com.asgg.api.chat;

import com.anthropic.core.http.StreamResponse;
import com.anthropic.models.beta.messages.BetaRawMessageStreamEvent;
import com.asgg.api.chat.ChatService.ChatTurn;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

/** Public website assistant. Streams the reply as plain UTF-8 text chunks. */
@RestController
public class ChatController {

    private final ChatService chat;

    public ChatController(ChatService chat) {
        this.chat = chat;
    }

    public record ChatRequest(@NotNull @Size(max = 100) List<@NotNull ChatTurn> messages) {}

    @PostMapping(path = "/chat", produces = MediaType.TEXT_PLAIN_VALUE)
    ResponseEntity<StreamingResponseBody> chat(@Valid @RequestBody ChatRequest request) {
        // Opening the stream here means API failures (bad key, rate limit) still become a clean 502.
        StreamResponse<BetaRawMessageStreamEvent> stream = chat.open(request.messages());

        StreamingResponseBody body = (OutputStream out) -> {
            try (stream) {
                chat.forEachText(stream, text -> {
                    try {
                        out.write(text.getBytes(StandardCharsets.UTF_8));
                        out.flush();
                    } catch (java.io.IOException e) {
                        // The visitor closed the chat; stop reading from the model.
                        throw new java.io.UncheckedIOException(e);
                    }
                });
            } catch (java.io.UncheckedIOException ignored) {
                // Client disconnected.
            }
        };
        return ResponseEntity.ok()
                .contentType(new MediaType(MediaType.TEXT_PLAIN, StandardCharsets.UTF_8))
                .cacheControl(CacheControl.noStore())
                .header("X-Accel-Buffering", "no")
                .body(body);
    }
}
