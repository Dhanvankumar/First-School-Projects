import { PageIntro } from '../components/PageIntro'
import { GALLERY } from '../data/gallery'

export function GalleryPage() {
  return (
    <section className="public-section public-page public-gallery">
      <PageIntro eyebrow="Places and learning" title="A little closer" accent="to our Ganga Ghaat.">
        Explore Patna’s riverfront and the Gyan Ganga learning program. Open an image to visit its source.
      </PageIntro>
      <div className="public-gallery-grid">
        {GALLERY.map(({ image, alt, title, credit, source }) => (
          <figure className="public-gallery-card" key={title}>
            <a href={source} target="_blank" rel="noreferrer" aria-label={`${title} — image source and license`}>
              <img src={image} alt={alt} loading="lazy" decoding="async" />
            </a>
            <figcaption className="public-gallery-overlay"><strong>{title}</strong><span>{credit}</span></figcaption>
          </figure>
        ))}
      </div>
      <p className="public-school-note">School activity photos and video galleries need the media module.</p>
    </section>
  )
}
