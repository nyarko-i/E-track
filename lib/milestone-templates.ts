// Standard milestone templates for E-Track.
// These reflect the typical Nutanix deployment workflow used by Enable IT Ghana.
// Templates are shown during project creation and on the milestones tab for quick population.

export type MilestoneTemplate = {
  title: string
  category: "standard" | "optional"
}

export const STANDARD_MILESTONES: MilestoneTemplate[] = [
  { title: "Kickoff Call", category: "standard" },
  { title: "Cluster Questionnaire Received", category: "standard" },
  { title: "Hardware Arrival & Racking", category: "standard" },
  { title: "Node Imaging", category: "standard" },
  { title: "Cluster Formation", category: "standard" },
  { title: "Base Cluster Configuration", category: "standard" },
  { title: "Prism Central Deployment", category: "standard" },
  { title: "Cluster License Applied", category: "standard" },
  { title: "LCM Updates", category: "standard" },
  { title: "As-Built Documentation", category: "standard" },
  { title: "Knowledge Transfer", category: "standard" },
]

export const OPTIONAL_MILESTONES: MilestoneTemplate[] = [
  { title: "Nutanix Files Installation", category: "optional" },
  { title: "Nutanix Objects Installation", category: "optional" },
  { title: "Nutanix Flow Network", category: "optional" },
  { title: "Nutanix Flow Security ", category: "optional" },
  { title: "Nutanix Kubernetes Platform", category: "optional" },
]

export const ALL_MILESTONE_TEMPLATES = [
  ...STANDARD_MILESTONES,
  ...OPTIONAL_MILESTONES,
]