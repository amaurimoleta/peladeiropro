// Ícones sólidos do PeladeiroPro (Phosphor, peso "fill").
// Os nomes seguem os que o app já usava, para trocar o conjunto num lugar só.
import type { ComponentType, SVGProps } from 'react'
import * as P from '@phosphor-icons/react/dist/ssr'

type PhosphorIcon = typeof P.House
type Weight = 'fill' | 'bold'

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'ref'> {
  size?: number | string
  /** Aceito por compatibilidade; ícones sólidos não têm traço. */
  strokeWidth?: number | string
}
export type LucideIcon = ComponentType<IconProps>

function solid(Icon: PhosphorIcon, weight: Weight = 'fill', name = Icon.displayName): LucideIcon {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const C = ({ strokeWidth, ...props }: IconProps) => <Icon weight={weight} aria-hidden {...props} />
  C.displayName = name
  return C
}

export const AlertCircle = solid(P.WarningCircle)
export const AlertTriangle = solid(P.Warning)
export const ArrowDownLeft = solid(P.ArrowDownLeft, 'bold')
export const ArrowLeft = solid(P.ArrowLeft, 'bold')
export const Camera = solid(P.Camera)
export const KeyRound = solid(P.Key)
export const Mail = solid(P.Envelope)
export const ShieldCheck = solid(P.ShieldCheck)
export const ArrowRight = solid(P.ArrowRight, 'bold')
export const ArrowUpRight = solid(P.ArrowUpRight, 'bold')
export const BadgeDollarSign = solid(P.CurrencyCircleDollar)
export const BarChart3 = solid(P.ChartBar)
export const House = solid(P.House)
export const CalendarPlus = solid(P.CalendarPlus)
export const CalendarRange = solid(P.CalendarDots)
export const Check = solid(P.Check, 'bold')
export const CheckCircle2 = solid(P.CheckCircle)
export const ChevronDown = solid(P.CaretDown, 'bold')
export const ChevronLeft = solid(P.CaretLeft, 'bold')
export const ChevronRight = solid(P.CaretRight, 'bold')
export const CircleDollarSign = solid(P.CurrencyCircleDollar)
export const Copy = solid(P.Copy)
export const Download = solid(P.DownloadSimple, 'bold')
export const Eye = solid(P.Eye)
export const EyeOff = solid(P.EyeSlash)
export const FileText = solid(P.FileText)
export const Goal = solid(P.SoccerBall)
export const Hand = solid(P.Hand)
export const HandCoins = solid(P.HandCoins)
export const History = solid(P.ClockCounterClockwise, 'bold')
export const Link2 = solid(P.Link, 'bold')
export const ListChecks = solid(P.ListChecks, 'bold')
export const Loader2 = solid(P.CircleNotch, 'bold')
export const Lock = solid(P.Lock)
export const LockOpen = solid(P.LockOpen)
export const LogOut = solid(P.SignOut, 'bold')
export const MessageCircle = solid(P.WhatsappLogo)
export const Mic = solid(P.Microphone)
export const MicOff = solid(P.MicrophoneSlash)
export const Monitor = solid(P.Monitor)
export const Moon = solid(P.Moon)
export const PaintBrush = solid(P.PaintBrush)
export const PartyPopper = solid(P.Confetti)
export const Phone = solid(P.Phone)
export const Plus = solid(P.Plus, 'bold')
export const Receipt = solid(P.Receipt)
export const Repeat = solid(P.Repeat, 'bold')
export const Scale = solid(P.Scales)
export const Send = solid(P.PaperPlaneRight)
export const Settings2 = solid(P.GearSix)
export const Shapes = solid(P.Shapes)
export const Shield = solid(P.Shield)
export const Shirt = solid(P.TShirt)
export const Sparkles = solid(P.Sparkle)
export const Sun = solid(P.Sun)
export const Tag = solid(P.Tag)
export const Ticket = solid(P.Ticket)
export const Trash2 = solid(P.Trash)
export const Undo2 = solid(P.ArrowCounterClockwise, 'bold')
export const UserPlus = solid(P.UserPlus)
export const UserRound = solid(P.User)
export const IdCard = solid(P.IdentificationCard)
export const DotsThree = solid(P.DotsThreeOutline)
export const CreditCard = solid(P.CreditCard)
export const Crown = solid(P.Crown)
export const Users = solid(P.UsersThree)
export const Wallet = solid(P.Wallet)
export const Printer = solid(P.Printer)
export const Trophy = solid(P.Trophy)
export const Zap = solid(P.Lightning)
export const TrendUp = solid(P.TrendUp, 'bold')
export const Image = solid(P.Image)
export const SealCheck = solid(P.SealCheck)
export const DeviceMobile = solid(P.DeviceMobile)
export const Export = solid(P.Export)
export const X = solid(P.X, 'bold')

// Nomes usados pelos componentes de base (janelas, menus, avisos).
export const XIcon = X
export const CheckIcon = Check
export const ChevronRightIcon = ChevronRight
export const ChevronDownIcon = ChevronDown
export const ChevronUpIcon = solid(P.CaretUp, 'bold')
export const CircleCheckIcon = CheckCircle2
export const InfoIcon = solid(P.Info)
export const TriangleAlertIcon = AlertTriangle
export const OctagonXIcon = solid(P.XCircle)
export const Loader2Icon = Loader2
