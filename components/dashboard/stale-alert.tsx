import { RiAlertLine } from "react-icons/ri"
import Link from "next/link"

type StaleProject = {
  id: string
  name: string
  clientName: string
  daysSinceUpdate: number
}

type StaleAlertProps = {
  projects: StaleProject[]
}

// Shown when one or more projects have not been updated in 7 or more days.
export function StaleAlert({ projects }: StaleAlertProps) {
  if (projects.length === 0) return null

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 flex gap-3">
      <RiAlertLine
        size={18}
        className="text-amber-600 shrink-0 mt-0.5"
      />
      <div>
        <p className="text-sm font-medium text-amber-800">
          {projects.length === 1
            ? "1 project needs an update"
            : `${projects.length} projects need an update`}
        </p>
        <ul className="mt-1.5 flex flex-col gap-1">
          {projects.map((p) => (
            <li key={p.id}>
              <Link
                href={`/projects/${p.id}`}
                className="text-sm text-amber-700 hover:text-amber-900 hover:underline"
              >
                {p.clientName} — {p.name}
                <span className="text-amber-500 ml-1">
                  ({p.daysSinceUpdate}d ago)
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}