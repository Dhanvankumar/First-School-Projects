import { ArrowUpRight, Image as ImageIcon } from 'lucide-react'
import { Link } from 'react-router'
import { COURSE_CATALOG } from '@/features/courses/data/courseCatalog'
import { PageIntro } from '../components/PageIntro'

export function CoursesPage() {
  return (
    <section className="public-section public-page public-courses">
      <PageIntro eyebrow="Courses offered" title="Find your next step." accent="Prepare with purpose.">
        Free daily competitive-exam mentorship in Patna, with additional courses online and through the app.
      </PageIntro>
      <ul className="public-course-grid">
        {COURSE_CATALOG.map((course, index) => (
          <li key={course.id}>
            <Link className="public-course-card" to={`/courses/${course.id}`} aria-label={`Explore ${course.title} course`}>
              <span className="public-course-image" aria-hidden="true">
                <span className="public-course-image-placeholder"><ImageIcon size={28} strokeWidth={1.5} /><span>{course.category}</span></span>
              </span>
              <span className="public-course-card-content">
                <span className="public-course-number">{String(index + 1).padStart(2, '0')}</span>
                <span className="public-course-card-title">{course.title}</span>
                <ArrowUpRight size={16} aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
