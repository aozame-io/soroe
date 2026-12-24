/**
 * The solid icon for each icon of icons.ts, in the same order. One that is drawn again to be filled
 * takes its drawing from drawings.solid.ts (`s`); the others fill the drawing of the line icon (`d`).
 */
// oxlint-disable import/no-namespace -- 全部の名前を 2 回書かない。束ねるときは、使った絵だけが残る
import * as d from './drawings';
import * as s from './drawings.solid';
// oxlint-enable import/no-namespace
import { svg, type Icon } from './svg';

// Arrows and directions
export const ArrowUpSolidIcon: Icon = (props) => svg(d.arrowUp, props, true);
export const ArrowDownSolidIcon: Icon = (props) => svg(d.arrowDown, props, true);
export const ArrowLeftSolidIcon: Icon = (props) => svg(d.arrowLeft, props, true);
export const ArrowRightSolidIcon: Icon = (props) => svg(d.arrowRight, props, true);
export const ArrowUpRightSolidIcon: Icon = (props) => svg(d.arrowUpRight, props, true);
export const ArrowUpDownSolidIcon: Icon = (props) => svg(d.arrowUpDown, props, true);
export const ChevronUpSolidIcon: Icon = (props) => svg(d.chevronUp, props, true);
export const ChevronDownSolidIcon: Icon = (props) => svg(d.chevronDown, props, true);
export const ChevronLeftSolidIcon: Icon = (props) => svg(d.chevronLeft, props, true);
export const ChevronRightSolidIcon: Icon = (props) => svg(d.chevronRight, props, true);
export const ChevronsUpDownSolidIcon: Icon = (props) => svg(d.chevronsUpDown, props, true);
export const ChevronsLeftSolidIcon: Icon = (props) => svg(d.chevronsLeft, props, true);
export const ChevronsRightSolidIcon: Icon = (props) => svg(d.chevronsRight, props, true);
export const CornerDownLeftSolidIcon: Icon = (props) => svg(d.cornerDownLeft, props, true);
export const BackspaceSolidIcon: Icon = (props) => svg(s.backspace, props, true);
export const UndoSolidIcon: Icon = (props) => svg(d.undo, props, true);
export const RedoSolidIcon: Icon = (props) => svg(d.redo, props, true);
export const ReloadSolidIcon: Icon = (props) => svg(d.reload, props, true);
export const ResetSolidIcon: Icon = (props) => svg(d.reset, props, true);
export const SyncSolidIcon: Icon = (props) => svg(d.sync, props, true);
export const MoveSolidIcon: Icon = (props) => svg(d.move, props, true);
export const ExpandSolidIcon: Icon = (props) => svg(d.expand, props, true);
export const ShrinkSolidIcon: Icon = (props) => svg(d.shrink, props, true);

// Actions
export const SearchSolidIcon: Icon = (props) => svg(s.search, props, true);
export const ZoomInSolidIcon: Icon = (props) => svg(s.zoomIn, props, true);
export const ZoomOutSolidIcon: Icon = (props) => svg(s.zoomOut, props, true);
export const PlusSolidIcon: Icon = (props) => svg(d.plus, props, true);
export const MinusSolidIcon: Icon = (props) => svg(d.minus, props, true);
export const CloseSolidIcon: Icon = (props) => svg(d.close, props, true);
export const CheckSolidIcon: Icon = (props) => svg(d.check, props, true);
export const CheckCheckSolidIcon: Icon = (props) => svg(d.checkCheck, props, true);
export const PencilSolidIcon: Icon = (props) => svg(d.pencil, props, true);
export const EraserSolidIcon: Icon = (props) => svg(d.eraser, props, true);
export const LineSolidIcon: Icon = (props) => svg(d.line, props, true);
export const LaserPointerSolidIcon: Icon = (props) => svg(d.laserPointer, props, true);
export const TrashSolidIcon: Icon = (props) => svg(s.trash, props, true);
export const CopySolidIcon: Icon = (props) => svg(d.copy, props, true);
export const ClipboardSolidIcon: Icon = (props) => svg(s.clipboard, props, true);
export const ScissorsSolidIcon: Icon = (props) => svg(d.scissors, props, true);
export const SaveSolidIcon: Icon = (props) => svg(s.save, props, true);
export const DownloadSolidIcon: Icon = (props) => svg(d.download, props, true);
export const UploadSolidIcon: Icon = (props) => svg(d.upload, props, true);
export const ShareSolidIcon: Icon = (props) => svg(d.share, props, true);
export const ExternalSolidIcon: Icon = (props) => svg(d.external, props, true);
export const LinkSolidIcon: Icon = (props) => svg(d.link, props, true);
export const UnlinkSolidIcon: Icon = (props) => svg(d.unlink, props, true);
export const FilterSolidIcon: Icon = (props) => svg(d.filter, props, true);
export const SlidersSolidIcon: Icon = (props) => svg(d.sliders, props, true);
export const SettingsSolidIcon: Icon = (props) => svg(d.settings, props, true);
export const MenuSolidIcon: Icon = (props) => svg(d.menu, props, true);
export const EllipsisSolidIcon: Icon = (props) => svg(d.ellipsis, props, true);
export const EllipsisVerticalSolidIcon: Icon = (props) => svg(d.ellipsisVertical, props, true);
export const GripSolidIcon: Icon = (props) => svg(d.grip, props, true);
export const EyeSolidIcon: Icon = (props) => svg(d.eye, props, true);
export const EyeOffSolidIcon: Icon = (props) => svg(d.eyeOff, props, true);
export const LockSolidIcon: Icon = (props) => svg(d.lock, props, true);
export const UnlockSolidIcon: Icon = (props) => svg(d.unlock, props, true);
export const LogInSolidIcon: Icon = (props) => svg(d.logIn, props, true);
export const LogOutSolidIcon: Icon = (props) => svg(d.logOut, props, true);
export const PowerSolidIcon: Icon = (props) => svg(d.power, props, true);
export const PrinterSolidIcon: Icon = (props) => svg(s.printer, props, true);
export const PinSolidIcon: Icon = (props) => svg(s.pin, props, true);

// Status
export const CircleCheckSolidIcon: Icon = (props) => svg(s.circleCheck, props, true);
export const CircleXSolidIcon: Icon = (props) => svg(s.circleX, props, true);
export const CirclePlusSolidIcon: Icon = (props) => svg(s.circlePlus, props, true);
export const CircleMinusSolidIcon: Icon = (props) => svg(s.circleMinus, props, true);
export const CircleAlertSolidIcon: Icon = (props) => svg(s.circleAlert, props, true);
export const InfoSolidIcon: Icon = (props) => svg(s.info, props, true);
export const HelpSolidIcon: Icon = (props) => svg(s.help, props, true);
export const WarningSolidIcon: Icon = (props) => svg(s.warning, props, true);
export const BanSolidIcon: Icon = (props) => svg(s.ban, props, true);
export const CircleSolidIcon: Icon = (props) => svg(d.circle, props, true);
export const DotSolidIcon: Icon = (props) => svg(s.dot, props, true);
export const RingSolidIcon: Icon = (props) => svg(d.ring, props, true);
export const SquareSolidIcon: Icon = (props) => svg(d.square, props, true);
export const SquareDashedSolidIcon: Icon = (props) => svg(d.squareDashed, props, true);
export const SquareCheckSolidIcon: Icon = (props) => svg(s.squareCheck, props, true);
export const LoaderSolidIcon: Icon = (props) => svg(d.loader, props, true);
export const ShieldSolidIcon: Icon = (props) => svg(d.shield, props, true);
export const ShieldCheckSolidIcon: Icon = (props) => svg(s.shieldCheck, props, true);
export const BellSolidIcon: Icon = (props) => svg(d.bell, props, true);
export const BellOffSolidIcon: Icon = (props) => svg(s.bellOff, props, true);

// People and messages
export const UserSolidIcon: Icon = (props) => svg(s.user, props, true);
export const UsersSolidIcon: Icon = (props) => svg(s.users, props, true);
export const UserPlusSolidIcon: Icon = (props) => svg(s.userPlus, props, true);
export const MailSolidIcon: Icon = (props) => svg(s.mail, props, true);
export const MessageSolidIcon: Icon = (props) => svg(d.message, props, true);
export const MessagesSolidIcon: Icon = (props) => svg(d.messages, props, true);
export const SendSolidIcon: Icon = (props) => svg(d.send, props, true);
export const InboxSolidIcon: Icon = (props) => svg(s.inbox, props, true);
export const PhoneSolidIcon: Icon = (props) => svg(d.phone, props, true);
export const HeartSolidIcon: Icon = (props) => svg(d.heart, props, true);
export const StarSolidIcon: Icon = (props) => svg(d.star, props, true);
export const BookmarkSolidIcon: Icon = (props) => svg(d.bookmark, props, true);
export const ThumbsUpSolidIcon: Icon = (props) => svg(s.thumbsUp, props, true);
export const ThumbsDownSolidIcon: Icon = (props) => svg(s.thumbsDown, props, true);
export const SmileSolidIcon: Icon = (props) => svg(s.smile, props, true);
export const AtSignSolidIcon: Icon = (props) => svg(d.atSign, props, true);

// Files and content
export const FileSolidIcon: Icon = (props) => svg(s.file, props, true);
export const FileTextSolidIcon: Icon = (props) => svg(s.fileText, props, true);
export const FilePlusSolidIcon: Icon = (props) => svg(s.filePlus, props, true);
export const FolderSolidIcon: Icon = (props) => svg(d.folder, props, true);
export const FolderOpenSolidIcon: Icon = (props) => svg(d.folderOpen, props, true);
export const FolderPlusSolidIcon: Icon = (props) => svg(s.folderPlus, props, true);
export const ArchiveSolidIcon: Icon = (props) => svg(s.archive, props, true);
export const PaperclipSolidIcon: Icon = (props) => svg(d.paperclip, props, true);
export const ImageSolidIcon: Icon = (props) => svg(s.image, props, true);
export const CameraSolidIcon: Icon = (props) => svg(d.camera, props, true);
export const VideoSolidIcon: Icon = (props) => svg(s.video, props, true);
export const BookSolidIcon: Icon = (props) => svg(s.book, props, true);
export const BookOpenSolidIcon: Icon = (props) => svg(s.bookOpen, props, true);
export const TagSolidIcon: Icon = (props) => svg(s.tag, props, true);
export const HashSolidIcon: Icon = (props) => svg(d.hash, props, true);
export const ListSolidIcon: Icon = (props) => svg(d.list, props, true);
export const ListChecksSolidIcon: Icon = (props) => svg(d.listChecks, props, true);
export const AlignLeftSolidIcon: Icon = (props) => svg(d.alignLeft, props, true);
export const AlignCenterSolidIcon: Icon = (props) => svg(d.alignCenter, props, true);
export const AlignRightSolidIcon: Icon = (props) => svg(d.alignRight, props, true);
export const TextLtrSolidIcon: Icon = (props) => svg(d.textLtr, props, true);
export const TextRtlSolidIcon: Icon = (props) => svg(d.textRtl, props, true);
export const BoldSolidIcon: Icon = (props) => svg(s.bold, props, true);
export const ItalicSolidIcon: Icon = (props) => svg(d.italic, props, true);
export const UnderlineSolidIcon: Icon = (props) => svg(d.underline, props, true);
export const TypeSolidIcon: Icon = (props) => svg(d.type, props, true);
export const QuoteSolidIcon: Icon = (props) => svg(s.quote, props, true);
export const PaletteSolidIcon: Icon = (props) => svg(s.palette, props, true);
export const EyedropperSolidIcon: Icon = (props) => svg(d.eyedropper, props, true);
export const RulerSolidIcon: Icon = (props) => svg(s.ruler, props, true);
export const AngleSolidIcon: Icon = (props) => svg(d.angle, props, true);
export const RotateLeftSolidIcon: Icon = (props) => svg(d.rotateLeft, props, true);
export const RotateRightSolidIcon: Icon = (props) => svg(d.rotateRight, props, true);
export const FlipHorizontalSolidIcon: Icon = (props) => svg(d.flipHorizontal, props, true);
export const Rotate3dSolidIcon: Icon = (props) => svg(s.rotate3d, props, true);

// Layout
export const HomeSolidIcon: Icon = (props) => svg(s.home, props, true);
export const GridSolidIcon: Icon = (props) => svg(s.grid, props, true);
export const AppsSolidIcon: Icon = (props) => svg(d.apps, props, true);
export const TableSolidIcon: Icon = (props) => svg(s.table, props, true);
export const ColumnsSolidIcon: Icon = (props) => svg(s.columns, props, true);
export const LayoutSolidIcon: Icon = (props) => svg(s.layout, props, true);
export const AspectRatioSolidIcon: Icon = (props) => svg(s.aspectRatio, props, true);
export const PanelLeftSolidIcon: Icon = (props) => svg(s.panelLeft, props, true);
export const PanelRightSolidIcon: Icon = (props) => svg(s.panelRight, props, true);
export const PanelBottomSolidIcon: Icon = (props) => svg(s.panelBottom, props, true);
export const LayersSolidIcon: Icon = (props) => svg(d.layers, props, true);
export const CompareSolidIcon: Icon = (props) => svg(d.compare, props, true);
export const ComponentSolidIcon: Icon = (props) => svg(s.component, props, true);

// Devices and code
export const MonitorSolidIcon: Icon = (props) => svg(d.monitor, props, true);
export const LaptopSolidIcon: Icon = (props) => svg(d.laptop, props, true);
export const SmartphoneSolidIcon: Icon = (props) => svg(s.smartphone, props, true);
export const DevicesSolidIcon: Icon = (props) => svg(d.devices, props, true);
export const RotateDeviceSolidIcon: Icon = (props) => svg(d.rotateDevice, props, true);
export const PointerSolidIcon: Icon = (props) => svg(d.pointer, props, true);
export const InspectSolidIcon: Icon = (props) => svg(d.inspect, props, true);
export const KeyboardSolidIcon: Icon = (props) => svg(s.keyboard, props, true);
export const TerminalSolidIcon: Icon = (props) => svg(s.terminal, props, true);
export const CodeSolidIcon: Icon = (props) => svg(d.code, props, true);
export const GitBranchSolidIcon: Icon = (props) => svg(d.gitBranch, props, true);
export const GitCommitSolidIcon: Icon = (props) => svg(d.gitCommit, props, true);
export const GitMergeSolidIcon: Icon = (props) => svg(d.gitMerge, props, true);
export const GitPullRequestSolidIcon: Icon = (props) => svg(d.gitPullRequest, props, true);
export const BugSolidIcon: Icon = (props) => svg(d.bug, props, true);
export const DatabaseSolidIcon: Icon = (props) => svg(s.database, props, true);
export const ServerSolidIcon: Icon = (props) => svg(s.server, props, true);
export const CloudSolidIcon: Icon = (props) => svg(d.cloud, props, true);
export const WifiSolidIcon: Icon = (props) => svg(d.wifi, props, true);
export const PlugSolidIcon: Icon = (props) => svg(d.plug, props, true);
export const KeySolidIcon: Icon = (props) => svg(s.key, props, true);
export const FlaskSolidIcon: Icon = (props) => svg(s.flask, props, true);
export const SparklesSolidIcon: Icon = (props) => svg(d.sparkles, props, true);
export const RobotSolidIcon: Icon = (props) => svg(s.robot, props, true);
export const GaugeSolidIcon: Icon = (props) => svg(s.gauge, props, true);
export const RocketSolidIcon: Icon = (props) => svg(s.rocket, props, true);

// Media
export const PlaySolidIcon: Icon = (props) => svg(d.play, props, true);
export const PauseSolidIcon: Icon = (props) => svg(s.pause, props, true);
export const StopSolidIcon: Icon = (props) => svg(d.stop, props, true);
export const SkipBackSolidIcon: Icon = (props) => svg(d.skipBack, props, true);
export const SkipForwardSolidIcon: Icon = (props) => svg(d.skipForward, props, true);
export const ShuffleSolidIcon: Icon = (props) => svg(d.shuffle, props, true);
export const RepeatSolidIcon: Icon = (props) => svg(d.repeat, props, true);
export const RepeatOneSolidIcon: Icon = (props) => svg(d.repeatOne, props, true);
export const QueueSolidIcon: Icon = (props) => svg(d.queue, props, true);
export const VolumeSolidIcon: Icon = (props) => svg(d.volume, props, true);
export const VolumeOffSolidIcon: Icon = (props) => svg(d.volumeOff, props, true);
export const CaptionsSolidIcon: Icon = (props) => svg(d.captions, props, true);
export const PictureInPictureSolidIcon: Icon = (props) => svg(d.pictureInPicture, props, true);
export const TheaterSolidIcon: Icon = (props) => svg(d.theater, props, true);
export const RewindSolidIcon: Icon = (props) => svg(d.rewind, props, true);
export const FastForwardSolidIcon: Icon = (props) => svg(d.fastForward, props, true);
export const MicSolidIcon: Icon = (props) => svg(d.mic, props, true);
export const MicOffSolidIcon: Icon = (props) => svg(s.micOff, props, true);
export const MusicSolidIcon: Icon = (props) => svg(d.music, props, true);

// Time and places
export const CalendarSolidIcon: Icon = (props) => svg(s.calendar, props, true);
export const ClockSolidIcon: Icon = (props) => svg(s.clock, props, true);
export const HistorySolidIcon: Icon = (props) => svg(d.history, props, true);
export const HourglassSolidIcon: Icon = (props) => svg(d.hourglass, props, true);
export const GlobeSolidIcon: Icon = (props) => svg(s.globe, props, true);
export const LanguageSolidIcon: Icon = (props) => svg(d.language, props, true);
export const MapPinSolidIcon: Icon = (props) => svg(s.mapPin, props, true);
export const MapSolidIcon: Icon = (props) => svg(s.map, props, true);
export const NavigationSolidIcon: Icon = (props) => svg(d.navigation, props, true);
export const FlagSolidIcon: Icon = (props) => svg(s.flag, props, true);
export const SunSolidIcon: Icon = (props) => svg(d.sun, props, true);
export const MoonSolidIcon: Icon = (props) => svg(d.moon, props, true);

// Business
export const CartSolidIcon: Icon = (props) => svg(s.cart, props, true);
export const BagSolidIcon: Icon = (props) => svg(d.bag, props, true);
export const CreditCardSolidIcon: Icon = (props) => svg(s.creditCard, props, true);
export const ReceiptSolidIcon: Icon = (props) => svg(s.receipt, props, true);
export const TruckSolidIcon: Icon = (props) => svg(s.truck, props, true);
export const GiftSolidIcon: Icon = (props) => svg(s.gift, props, true);
export const BriefcaseSolidIcon: Icon = (props) => svg(s.briefcase, props, true);
export const BuildingSolidIcon: Icon = (props) => svg(s.building, props, true);
export const ChartBarSolidIcon: Icon = (props) => svg(s.chartBar, props, true);
export const ChartLineSolidIcon: Icon = (props) => svg(d.chartLine, props, true);
export const ChartPieSolidIcon: Icon = (props) => svg(d.chartPie, props, true);
export const TrendingUpSolidIcon: Icon = (props) => svg(d.trendingUp, props, true);
export const TrendingDownSolidIcon: Icon = (props) => svg(d.trendingDown, props, true);
export const TargetSolidIcon: Icon = (props) => svg(s.target, props, true);
export const ActivitySolidIcon: Icon = (props) => svg(d.activity, props, true);
export const ZapSolidIcon: Icon = (props) => svg(d.zap, props, true);
export const LightbulbSolidIcon: Icon = (props) => svg(d.lightbulb, props, true);
export const AwardSolidIcon: Icon = (props) => svg(d.award, props, true);
