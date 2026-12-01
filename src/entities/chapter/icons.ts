import {
  Activity, Baby, Bone, BookOpen, ChartNoAxesCombined, ClipboardPlus, Dna,
  HeartPulse, Layers, Microscope, Pill, Scissors, ShieldPlus, Stethoscope, type LucideIcon,
} from 'lucide-react'

const subjectIcons: Record<string, LucideIcon> = {
  anatomy: Bone,
  physiology: Activity,
  pathology: Microscope,
  microbiology: Dna,
  pharmacology: Pill,
  statistics: ChartNoAxesCombined,
  periop: HeartPulse,
  principles: ClipboardPlus,
  gi: Scissors,
  trauma: ShieldPlus,
  specialties: Stethoscope,
}

export function chapterIcon(group?: string, code?: string) {
  if (code === 'P1-AN-08' || code === 'P2-17') return Baby
  return (group && subjectIcons[group]) || BookOpen
}

export function paperIcon(paper: number) {
  return paper === 1 ? Microscope : paper === 2 ? Stethoscope : Layers
}
