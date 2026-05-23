"use client"

import { useState } from "react"
import { RiCheckboxCircleLine, RiCheckboxBlankCircleLine } from "react-icons/ri"
import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/modal"
import { STANDARD_MILESTONES, OPTIONAL_MILESTONES } from "@/lib/milestone-templates"
import { cn } from "@/lib/utils"

type Props = {
  existingTitles: string[]
  onAdd: (titles: string[]) => void
}

// Shown on the milestones tab — allows adding from the standard template list.
// Only milestones not already on the project are shown.
export function MilestoneTemplatePicker({ existingTitles, onAdd }: Props) {
  const [showModal, setShowModal] = useState(false)
  const [selected, setSelected] = useState<string[]>([])

  const availableStandard = STANDARD_MILESTONES.filter(
    (m) => !existingTitles.includes(m.title)
  )
  const availableOptional = OPTIONAL_MILESTONES.filter(
    (m) => !existingTitles.includes(m.title)
  )
  const allAvailable = [...availableStandard, ...availableOptional]

  const toggle = (title: string) => {
    setSelected((prev) =>
      prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]
    )
  }

  const selectAll = () => {
    setSelected(allAvailable.map((m) => m.title))
  }

  const handleAdd = () => {
    if (selected.length === 0) return
    onAdd(selected)
    setSelected([])
    setShowModal(false)
  }

  const handleOpen = () => {
    setSelected(availableStandard.map((m) => m.title))
    setShowModal(true)
  }

  if (allAvailable.length === 0) return null

  return (
    <>
      <Button variant="ghost" size="sm" onClick={handleOpen} className="text-[#1a3560]">
        + Add from template
      </Button>

      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setSelected([]) }}
        title="Add from Template"
        size="md"
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm text-[#64748b]">
            Select milestones to add. Standard milestones are pre-selected.
          </p>

          {availableStandard.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-[#94a3b8] uppercase tracking-wide">
                  Standard
                </p>
                <button
                  onClick={selectAll}
                  className="text-xs text-[#1a3560] hover:underline"
                >
                  Select all
                </button>
              </div>
              <div className="border border-[#e2e8f0] rounded-lg divide-y divide-[#f1f5f9]">
                {availableStandard.map((m, i) => {
                  const isSelected = selected.includes(m.title)
                  return (
                    <button
                      key={i}
                      onClick={() => toggle(m.title)}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors",
                        isSelected ? "bg-[#f0f4fa]" : "hover:bg-[#f8fafc]"
                      )}
                    >
                      <span className={cn(
                        "shrink-0",
                        isSelected ? "text-[#0a1628]" : "text-[#cbd5e1]"
                      )}>
                        {isSelected
                          ? <RiCheckboxCircleLine size={17} />
                          : <RiCheckboxBlankCircleLine size={17} />}
                      </span>
                      <span className="text-sm text-[#0f172a]">{m.title}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {availableOptional.length > 0 && (
            <div>
              <p className="text-xs font-medium text-[#94a3b8] uppercase tracking-wide mb-2">
                Optional Add-ons
              </p>
              <div className="border border-[#e2e8f0] rounded-lg divide-y divide-[#f1f5f9]">
                {availableOptional.map((m, i) => {
                  const isSelected = selected.includes(m.title)
                  return (
                    <button
                      key={i}
                      onClick={() => toggle(m.title)}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors",
                        isSelected ? "bg-[#f0f4fa]" : "hover:bg-[#f8fafc]"
                      )}
                    >
                      <span className={cn(
                        "shrink-0",
                        isSelected ? "text-[#0a1628]" : "text-[#cbd5e1]"
                      )}>
                        {isSelected
                          ? <RiCheckboxCircleLine size={17} />
                          : <RiCheckboxBlankCircleLine size={17} />}
                      </span>
                      <span className="text-sm text-[#0f172a]">{m.title}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => { setShowModal(false); setSelected([]) }}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleAdd}
              disabled={selected.length === 0}
            >
              Add {selected.length > 0 ? `${selected.length} milestone${selected.length !== 1 ? "s" : ""}` : ""}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}