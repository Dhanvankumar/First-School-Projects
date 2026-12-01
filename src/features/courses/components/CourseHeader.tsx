import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { BrandMark, BrandName } from '@/components/common/BrandMark'
import { ThemeToggle } from '@/components/common/ThemeToggle'

export function CourseHeader({ backTo, backLabel }: { backTo: string; backLabel: string }) {
  return (
    <header className="course-header">
      <div className="course-header-inner">
        <Link to="/" className="course-brand" aria-label="Arun Sir Ganga Ghaat home">
          <BrandMark className="size-10" />
          <BrandName />
        </Link>
        <nav className="course-header-nav" aria-label="Course navigation">
          <Link to={backTo}><ArrowLeft size={15} aria-hidden />{backLabel}</Link>
          <Link to="/#courses">All courses</Link>
        </nav>
        <div className="course-header-actions">
          <ThemeToggle />
          <Link to="/login" className="course-sign-in">Sign in <ArrowUpRight size={15} aria-hidden /></Link>
        </div>
      </div>
    </header>
  )
}
