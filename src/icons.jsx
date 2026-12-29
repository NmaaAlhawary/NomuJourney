// One line-icon family (lucide) for quiz options and pathways, matching the htux.org outline icons.
import {
  Laptop, Puzzle, Wrench, ShoppingBag, Hospital, Store, Truck, Smartphone, Sheet, Code, Cpu, Box, House, HardHat,
  Monitor, Hammer, Sprout, BookOpen, Blocks, Hand, Sigma, Dna, Palette, MessagesSquare, CodeXml, Presentation,
  Factory, Globe, Rocket, Bot, Banknote, Building2, ChartColumn, Briefcase, AppWindow, Terminal, Stethoscope,
  PlugZap, ChartSpline, Printer,
} from 'lucide-react'

const MAP = {
  Laptop, Puzzle, Wrench, ShoppingBag, Hospital, Store, Truck, Smartphone, Sheet, Code, Cpu, Box, House, HardHat,
  Monitor, Hammer, Sprout, BookOpen, Blocks, Hand, Sigma, Dna, Palette, MessagesSquare, CodeXml, Presentation,
  Factory, Globe, Rocket, Bot, Banknote, Building2, ChartColumn, Briefcase, AppWindow, Terminal, Stethoscope,
  PlugZap, ChartSpline, Printer,
}

export const ICON_NAMES = Object.keys(MAP)

export default function Icon({ name, size = 24, strokeWidth = 1.75, ...rest }) {
  const C = MAP[name] || Box
  return <C size={size} strokeWidth={strokeWidth} aria-hidden {...rest} />
}
