/* oxlint-disable max-lines -- 1 行 1 アイコンの一覧。分けると、どこに何があるか探しにくくなる */
/**
 * One component for each drawing. The comment has the words people may look for: an editor shows it
 * with a picture of the icon, and the list in the guide is searched by it. The icon picker of Soroe UI
 * has the same words: after a change run `mise run ui:icons`, and add the Japanese and Chinese names in
 * packages/ui/jsx/lib/iconData.
 *
 * An icon with a drawing of its own for solid (drawings.solid.ts) takes both, and a theme or the
 * `solid` prop says which one is seen.
 *
 * Plain functions with nothing around them, so that a bundler drops the ones an app does not import.
 */
// oxlint-disable import/no-namespace -- 全部の名前を 2 回書かない。束ねるときは、使った絵だけが残る
import * as d from './drawings';
import * as s from './drawings.solid';
// oxlint-enable import/no-namespace
import { svg, type Icon } from './svg';

export type { Icon, IconProps } from './svg';

// Arrows and directions
/** Top. */
export const ArrowUpIcon: Icon = (props) => svg(d.arrowUp, props);
/** Bottom. */
export const ArrowDownIcon: Icon = (props) => svg(d.arrowDown, props);
/** Back, previous. */
export const ArrowLeftIcon: Icon = (props) => svg(d.arrowLeft, props);
/** Next, forward. */
export const ArrowRightIcon: Icon = (props) => svg(d.arrowRight, props);
/** Outside. */
export const ArrowUpRightIcon: Icon = (props) => svg(d.arrowUpRight, props);
/** Sort, order. */
export const ArrowUpDownIcon: Icon = (props) => svg(d.arrowUpDown, props);
/** Collapse, less. */
export const ChevronUpIcon: Icon = (props) => svg(d.chevronUp, props);
/** Expand, more, dropdown. */
export const ChevronDownIcon: Icon = (props) => svg(d.chevronDown, props);
/** Back, previous. */
export const ChevronLeftIcon: Icon = (props) => svg(d.chevronLeft, props);
/** Next, more. */
export const ChevronRightIcon: Icon = (props) => svg(d.chevronRight, props);
/** Select, sort. */
export const ChevronsUpDownIcon: Icon = (props) => svg(d.chevronsUpDown, props);
/** First, collapse. */
export const ChevronsLeftIcon: Icon = (props) => svg(d.chevronsLeft, props);
/** Last, expand. */
export const ChevronsRightIcon: Icon = (props) => svg(d.chevronsRight, props);
/** Enter, return, reply. */
export const CornerDownLeftIcon: Icon = (props) => svg(d.cornerDownLeft, props);
/** Delete the character before, erase, on-screen keyboard. */
export const BackspaceIcon: Icon = (props) => svg(d.backspace, props, false, s.backspace);
/** Back, revert. */
export const UndoIcon: Icon = (props) => svg(d.undo, props);
/** Again, repeat. */
export const RedoIcon: Icon = (props) => svg(d.redo, props);
/** Refresh, rotate, clockwise. */
export const ReloadIcon: Icon = (props) => svg(d.reload, props);
/** Restore, rotate, counterclockwise. */
export const ResetIcon: Icon = (props) => svg(d.reset, props);
/** Refresh, update, exchange. */
export const SyncIcon: Icon = (props) => svg(d.sync, props);
/** Drag, pan. */
export const MoveIcon: Icon = (props) => svg(d.move, props);
/** Fullscreen, maximize. */
export const ExpandIcon: Icon = (props) => svg(d.expand, props);
/** Exit fullscreen, minimize. */
export const ShrinkIcon: Icon = (props) => svg(d.shrink, props);

// Actions
/** Find, look, magnifier. */
export const SearchIcon: Icon = (props) => svg(d.search, props, false, s.search);
/** Magnify, larger. */
export const ZoomInIcon: Icon = (props) => svg(d.zoomIn, props, false, s.zoomIn);
/** Smaller. */
export const ZoomOutIcon: Icon = (props) => svg(d.zoomOut, props, false, s.zoomOut);
/** Add, new, create. */
export const PlusIcon: Icon = (props) => svg(d.plus, props);
/** Remove, subtract. */
export const MinusIcon: Icon = (props) => svg(d.minus, props);
/** X, cancel, dismiss, remove. */
export const CloseIcon: Icon = (props) => svg(d.close, props);
/** Done, ok, selected, tick. */
export const CheckIcon: Icon = (props) => svg(d.check, props);
/** Read all, done. */
export const CheckCheckIcon: Icon = (props) => svg(d.checkCheck, props);
/** Edit, write. */
export const PencilIcon: Icon = (props) => svg(d.pencil, props);
/** Rub out, delete, drawing. */
export const EraserIcon: Icon = (props) => svg(d.eraser, props);
/** Straight, stroke, drawing. */
export const LineIcon: Icon = (props) => svg(d.line, props);
/** Present, point, highlight. */
export const LaserPointerIcon: Icon = (props) => svg(d.laserPointer, props);
/** Delete, remove, clear, bin. */
export const TrashIcon: Icon = (props) => svg(d.trash, props, false, s.trash);
/** Duplicate. */
export const CopyIcon: Icon = (props) => svg(d.copy, props);
/** Paste. */
export const ClipboardIcon: Icon = (props) => svg(d.clipboard, props, false, s.clipboard);
/** Cut. */
export const ScissorsIcon: Icon = (props) => svg(d.scissors, props);
/** Floppy disk, store. */
export const SaveIcon: Icon = (props) => svg(d.save, props, false, s.save);
/** Save, get. */
export const DownloadIcon: Icon = (props) => svg(d.download, props);
/** Send, import. */
export const UploadIcon: Icon = (props) => svg(d.upload, props);
/** Network, send. */
export const ShareIcon: Icon = (props) => svg(d.share, props);
/** Open, link, new window. */
export const ExternalIcon: Icon = (props) => svg(d.external, props);
/** Url, chain. */
export const LinkIcon: Icon = (props) => svg(d.link, props);
/** Break, url. */
export const UnlinkIcon: Icon = (props) => svg(d.unlink, props);
/** Funnel, narrow. */
export const FilterIcon: Icon = (props) => svg(d.filter, props);
/** Adjust, controls, options, filter. */
export const SlidersIcon: Icon = (props) => svg(d.sliders, props);
/** Cog, gear, preferences, options. */
export const SettingsIcon: Icon = (props) => svg(d.settings, props);
/** Hamburger, navigation. */
export const MenuIcon: Icon = (props) => svg(d.menu, props);
/** More, dots, horizontal. */
export const EllipsisIcon: Icon = (props) => svg(d.ellipsis, props);
/** More, dots, kebab. */
export const EllipsisVerticalIcon: Icon = (props) => svg(d.ellipsisVertical, props);
/** Drag, handle, reorder. */
export const GripIcon: Icon = (props) => svg(d.grip, props);
/** Show, view, visible, preview. */
export const EyeIcon: Icon = (props) => svg(d.eye, props);
/** Hide, hidden. */
export const EyeOffIcon: Icon = (props) => svg(d.eyeOff, props);
/** Secure, private, password. */
export const LockIcon: Icon = (props) => svg(d.lock, props);
/** Open. */
export const UnlockIcon: Icon = (props) => svg(d.unlock, props);
/** Sign in, enter. */
export const LogInIcon: Icon = (props) => svg(d.logIn, props);
/** Sign out, exit, leave. */
export const LogOutIcon: Icon = (props) => svg(d.logOut, props);
/** On, off, shut down. */
export const PowerIcon: Icon = (props) => svg(d.power, props);
/** Print, paper. */
export const PrinterIcon: Icon = (props) => svg(d.printer, props, false, s.printer);
/** Keep, fix, attach. */
export const PinIcon: Icon = (props) => svg(d.pin, props, false, s.pin);

// Status
/** Success, pass, done. */
export const CircleCheckIcon: Icon = (props) => svg(d.circleCheck, props, false, s.circleCheck);
/** Error, fail, cancel. */
export const CircleXIcon: Icon = (props) => svg(d.circleX, props, false, s.circleX);
/** Add, new. */
export const CirclePlusIcon: Icon = (props) => svg(d.circlePlus, props, false, s.circlePlus);
/** Remove. */
export const CircleMinusIcon: Icon = (props) => svg(d.circleMinus, props, false, s.circleMinus);
/** Error, attention, important. */
export const CircleAlertIcon: Icon = (props) => svg(d.circleAlert, props, false, s.circleAlert);
/** About, details. */
export const InfoIcon: Icon = (props) => svg(d.info, props, false, s.info);
/** Question, support. */
export const HelpIcon: Icon = (props) => svg(d.help, props, false, s.help);
/** Alert, caution, triangle. */
export const WarningIcon: Icon = (props) => svg(d.warning, props, false, s.warning);
/** Forbidden, block, not allowed. */
export const BanIcon: Icon = (props) => svg(d.ban, props, false, s.ban);
/** Empty, radio. */
export const CircleIcon: Icon = (props) => svg(d.circle, props);
/** Point, unread, changed. */
export const DotIcon: Icon = (props) => svg(d.dot, props, false, s.dot);
/** Small circle, affected, related. */
export const RingIcon: Icon = (props) => svg(d.ring, props);
/** Checkbox, empty, shape. */
export const SquareIcon: Icon = (props) => svg(d.square, props);
/** Outline, selection, border. */
export const SquareDashedIcon: Icon = (props) => svg(d.squareDashed, props);
/** Checkbox, task, todo. */
export const SquareCheckIcon: Icon = (props) => svg(d.squareCheck, props, false, s.squareCheck);
/** Loading, spinner, wait, busy. */
export const LoaderIcon: Icon = (props) => svg(d.loader, props);
/** Security, protect, safe. */
export const ShieldIcon: Icon = (props) => svg(d.shield, props);
/** Security, verified, safe. */
export const ShieldCheckIcon: Icon = (props) => svg(d.shieldCheck, props, false, s.shieldCheck);
/** Notification, alert. */
export const BellIcon: Icon = (props) => svg(d.bell, props);
/** Mute, notification. */
export const BellOffIcon: Icon = (props) => svg(d.bellOff, props, false, s.bellOff);

// People and messages
/** Person, account, profile. */
export const UserIcon: Icon = (props) => svg(d.user, props, false, s.user);
/** People, team, group, members. */
export const UsersIcon: Icon = (props) => svg(d.users, props, false, s.users);
/** Invite, add, member. */
export const UserPlusIcon: Icon = (props) => svg(d.userPlus, props, false, s.userPlus);
/** Email, envelope, letter. */
export const MailIcon: Icon = (props) => svg(d.mail, props, false, s.mail);
/** Chat, comment, talk. */
export const MessageIcon: Icon = (props) => svg(d.message, props);
/** Chat, conversation, comments. */
export const MessagesIcon: Icon = (props) => svg(d.messages, props);
/** Paper plane, submit. */
export const SendIcon: Icon = (props) => svg(d.send, props);
/** Tray, mail. */
export const InboxIcon: Icon = (props) => svg(d.inbox, props, false, s.inbox);
/** Call, telephone, contact. */
export const PhoneIcon: Icon = (props) => svg(d.phone, props);
/** Like, love, favorite. */
export const HeartIcon: Icon = (props) => svg(d.heart, props);
/** Favorite, rating. */
export const StarIcon: Icon = (props) => svg(d.star, props);
/** Save, read later. */
export const BookmarkIcon: Icon = (props) => svg(d.bookmark, props);
/** Like, good, approve. */
export const ThumbsUpIcon: Icon = (props) => svg(d.thumbsUp, props, false, s.thumbsUp);
/** Dislike, bad, reject. */
export const ThumbsDownIcon: Icon = (props) => svg(d.thumbsDown, props, false, s.thumbsDown);
/** Emoji, happy, reaction. */
export const SmileIcon: Icon = (props) => svg(d.smile, props, false, s.smile);
/** Mention, email address. */
export const AtSignIcon: Icon = (props) => svg(d.atSign, props);

// Files and content
/** Document, page. */
export const FileIcon: Icon = (props) => svg(d.file, props, false, s.file);
/** Document, page, docs, article. */
export const FileTextIcon: Icon = (props) => svg(d.fileText, props, false, s.fileText);
/** New, document, add. */
export const FilePlusIcon: Icon = (props) => svg(d.filePlus, props, false, s.filePlus);
/** Directory. */
export const FolderIcon: Icon = (props) => svg(d.folder, props);
/** Directory. */
export const FolderOpenIcon: Icon = (props) => svg(d.folderOpen, props);
/** New, directory, add. */
export const FolderPlusIcon: Icon = (props) => svg(d.folderPlus, props, false, s.folderPlus);
/** Box, store. */
export const ArchiveIcon: Icon = (props) => svg(d.archive, props, false, s.archive);
/** Attach, attachment, file. */
export const PaperclipIcon: Icon = (props) => svg(d.paperclip, props);
/** Picture, photo. */
export const ImageIcon: Icon = (props) => svg(d.image, props, false, s.image);
/** Photo, picture. */
export const CameraIcon: Icon = (props) => svg(d.camera, props);
/** Movie, film, record. */
export const VideoIcon: Icon = (props) => svg(d.video, props, false, s.video);
/** Read, guide, documentation. */
export const BookIcon: Icon = (props) => svg(d.book, props, false, s.book);
/** Read, guide, documentation. */
export const BookOpenIcon: Icon = (props) => svg(d.bookOpen, props, false, s.bookOpen);
/** Label, price, category. */
export const TagIcon: Icon = (props) => svg(d.tag, props, false, s.tag);
/** Number, channel, topic. */
export const HashIcon: Icon = (props) => svg(d.hash, props);
/** Bullets, items. */
export const ListIcon: Icon = (props) => svg(d.list, props);
/** Todo, tasks. */
export const ListChecksIcon: Icon = (props) => svg(d.listChecks, props);
/** Text, format. */
export const AlignLeftIcon: Icon = (props) => svg(d.alignLeft, props);
/** Text, format. */
export const AlignCenterIcon: Icon = (props) => svg(d.alignCenter, props);
/** Text, format. */
export const AlignRightIcon: Icon = (props) => svg(d.alignRight, props);
/** Text, direction, left to right. */
export const TextLtrIcon: Icon = (props) => svg(d.textLtr, props);
/** Text, direction, right to left, Arabic, Hebrew. */
export const TextRtlIcon: Icon = (props) => svg(d.textRtl, props);
/** Text, format, strong. */
export const BoldIcon: Icon = (props) => svg(d.bold, props, false, s.bold);
/** Text, format, emphasis. */
export const ItalicIcon: Icon = (props) => svg(d.italic, props);
/** Text, format. */
export const UnderlineIcon: Icon = (props) => svg(d.underline, props);
/** Text, font, letter. */
export const TypeIcon: Icon = (props) => svg(d.type, props);
/** Citation, text. */
export const QuoteIcon: Icon = (props) => svg(d.quote, props, false, s.quote);
/** Color, theme, design. */
export const PaletteIcon: Icon = (props) => svg(d.palette, props, false, s.palette);
/** Color, pick. */
export const EyedropperIcon: Icon = (props) => svg(d.eyedropper, props);
/** Measure, size. */
export const RulerIcon: Icon = (props) => svg(d.ruler, props, false, s.ruler);
/** Degrees, rotation, perspective. */
export const AngleIcon: Icon = (props) => svg(d.angle, props);
/** Turn, counterclockwise, quarter turn. */
export const RotateLeftIcon: Icon = (props) => svg(d.rotateLeft, props);
/** Turn, clockwise, quarter turn. */
export const RotateRightIcon: Icon = (props) => svg(d.rotateRight, props);
/** Mirror, reflect, left and right. */
export const FlipHorizontalIcon: Icon = (props) => svg(d.flipHorizontal, props);
/** Turn, orbit, spin. */
export const Rotate3dIcon: Icon = (props) => svg(d.rotate3d, props, false, s.rotate3d);

// Layout
/** House, start, top. */
export const HomeIcon: Icon = (props) => svg(d.home, props, false, s.home);
/** Table, cells. */
export const GridIcon: Icon = (props) => svg(d.grid, props, false, s.grid);
/** Grid, tiles, dashboard, cards. */
export const AppsIcon: Icon = (props) => svg(d.apps, props);
/** Rows, spreadsheet, data. */
export const TableIcon: Icon = (props) => svg(d.table, props, false, s.table);
/** Split, two. */
export const ColumnsIcon: Icon = (props) => svg(d.columns, props, false, s.columns);
/** Template, design, page. */
export const LayoutIcon: Icon = (props) => svg(d.layout, props, false, s.layout);
/** Proportion, width, height, size. */
export const AspectRatioIcon: Icon = (props) => svg(d.aspectRatio, props, false, s.aspectRatio);
/** Sidebar, navigation. */
export const PanelLeftIcon: Icon = (props) => svg(d.panelLeft, props, false, s.panelLeft);
/** Sidebar, details. */
export const PanelRightIcon: Icon = (props) => svg(d.panelRight, props, false, s.panelRight);
/** Drawer, console. */
export const PanelBottomIcon: Icon = (props) => svg(d.panelBottom, props, false, s.panelBottom);
/** Stack, levels. */
export const LayersIcon: Icon = (props) => svg(d.layers, props);
/** Diff, before, after. */
export const CompareIcon: Icon = (props) => svg(d.compare, props);
/** Cube, package, box, block. */
export const ComponentIcon: Icon = (props) => svg(d.component, props, false, s.component);

// Devices and code
/** Desktop, screen, display. */
export const MonitorIcon: Icon = (props) => svg(d.monitor, props);
/** Computer, notebook. */
export const LaptopIcon: Icon = (props) => svg(d.laptop, props);
/** Mobile, phone, device. */
export const SmartphoneIcon: Icon = (props) => svg(d.smartphone, props, false, s.smartphone);
/** Responsive, screens. */
export const DevicesIcon: Icon = (props) => svg(d.devices, props);
/** Orientation, portrait, landscape. */
export const RotateDeviceIcon: Icon = (props) => svg(d.rotateDevice, props);
/** Cursor, mouse, click, select. */
export const PointerIcon: Icon = (props) => svg(d.pointer, props);
/** Pick an element, select, developer tools. */
export const InspectIcon: Icon = (props) => svg(d.inspect, props);
/** Keys, shortcut, type. */
export const KeyboardIcon: Icon = (props) => svg(d.keyboard, props, false, s.keyboard);
/** Console, command, shell. */
export const TerminalIcon: Icon = (props) => svg(d.terminal, props, false, s.terminal);
/** Source, developer. */
export const CodeIcon: Icon = (props) => svg(d.code, props);
/** Version, fork. */
export const GitBranchIcon: Icon = (props) => svg(d.gitBranch, props);
/** Version, change, history. */
export const GitCommitIcon: Icon = (props) => svg(d.gitCommit, props);
/** Merged, join, combine, version. */
export const GitMergeIcon: Icon = (props) => svg(d.gitMerge, props);
/** Review, merge request, propose a change. */
export const GitPullRequestIcon: Icon = (props) => svg(d.gitPullRequest, props);
/** Error, issue, insect. */
export const BugIcon: Icon = (props) => svg(d.bug, props);
/** Storage, data, sql. */
export const DatabaseIcon: Icon = (props) => svg(d.database, props, false, s.database);
/** Hosting, backend, rack. */
export const ServerIcon: Icon = (props) => svg(d.server, props, false, s.server);
/** Storage, weather. */
export const CloudIcon: Icon = (props) => svg(d.cloud, props);
/** Network, internet, signal. */
export const WifiIcon: Icon = (props) => svg(d.wifi, props);
/** Connect, integration, extension. */
export const PlugIcon: Icon = (props) => svg(d.plug, props);
/** Password, access, token. */
export const KeyIcon: Icon = (props) => svg(d.key, props, false, s.key);
/** Test, experiment, lab. */
export const FlaskIcon: Icon = (props) => svg(d.flask, props, false, s.flask);
/** Ai, magic, new, generate. */
export const SparklesIcon: Icon = (props) => svg(d.sparkles, props);
/** Ai, bot, agent, automation. */
export const RobotIcon: Icon = (props) => svg(d.robot, props, false, s.robot);
/** Speed, performance, meter, dashboard. */
export const GaugeIcon: Icon = (props) => svg(d.gauge, props, false, s.gauge);
/** Release, launch, deploy, ship. */
export const RocketIcon: Icon = (props) => svg(d.rocket, props, false, s.rocket);

// Media
/** Start, run. */
export const PlayIcon: Icon = (props) => svg(d.play, props);
/** Wait, hold. */
export const PauseIcon: Icon = (props) => svg(d.pause, props, false, s.pause);
/** End, cancel, halt. */
export const StopIcon: Icon = (props) => svg(d.stop, props);
/** Previous, track. */
export const SkipBackIcon: Icon = (props) => svg(d.skipBack, props);
/** Next, track. */
export const SkipForwardIcon: Icon = (props) => svg(d.skipForward, props);
/** Random, mix, order. */
export const ShuffleIcon: Icon = (props) => svg(d.shuffle, props);
/** Loop, again, all. */
export const RepeatIcon: Icon = (props) => svg(d.repeat, props);
/** Loop, again, single. */
export const RepeatOneIcon: Icon = (props) => svg(d.repeatOne, props);
/** Up next, playlist, list. */
export const QueueIcon: Icon = (props) => svg(d.queue, props);
/** Sound, audio, speaker. */
export const VolumeIcon: Icon = (props) => svg(d.volume, props);
/** Mute, sound, audio. */
export const VolumeOffIcon: Icon = (props) => svg(d.volumeOff, props);
/** Subtitles, closed captions, text. */
export const CaptionsIcon: Icon = (props) => svg(d.captions, props);
/** Mini player, small window, floating video. */
export const PictureInPictureIcon: Icon = (props) => svg(d.pictureInPicture, props);
/** Wide view, cinema, video. */
export const TheaterIcon: Icon = (props) => svg(d.theater, props);
/** Back, seconds, seek. */
export const RewindIcon: Icon = (props) => svg(d.rewind, props);
/** Ahead, seconds, seek. */
export const FastForwardIcon: Icon = (props) => svg(d.fastForward, props);
/** Microphone, record, voice. */
export const MicIcon: Icon = (props) => svg(d.mic, props);
/** Mute, microphone, silent. */
export const MicOffIcon: Icon = (props) => svg(d.micOff, props, false, s.micOff);
/** Sound, song, note. */
export const MusicIcon: Icon = (props) => svg(d.music, props);

// Time and places
/** Date, schedule, day. */
export const CalendarIcon: Icon = (props) => svg(d.calendar, props, false, s.calendar);
/** Time, hour. */
export const ClockIcon: Icon = (props) => svg(d.clock, props, false, s.clock);
/** Recent, past, log. */
export const HistoryIcon: Icon = (props) => svg(d.history, props);
/** Wait, pending, time left. */
export const HourglassIcon: Icon = (props) => svg(d.hourglass, props);
/** World, web, internet. */
export const GlobeIcon: Icon = (props) => svg(d.globe, props, false, s.globe);
/** Language, locale, translate: 文 and A. */
export const LanguageIcon: Icon = (props) => svg(d.language, props);
/** Location, place, address. */
export const MapPinIcon: Icon = (props) => svg(d.mapPin, props, false, s.mapPin);
/** Location, directions. */
export const MapIcon: Icon = (props) => svg(d.map, props, false, s.map);
/** Compass, direction, location. */
export const NavigationIcon: Icon = (props) => svg(d.navigation, props);
/** Report, goal, country. */
export const FlagIcon: Icon = (props) => svg(d.flag, props, false, s.flag);
/** Light, theme, day, weather. */
export const SunIcon: Icon = (props) => svg(d.sun, props);
/** Dark, theme, night. */
export const MoonIcon: Icon = (props) => svg(d.moon, props);

// Business
/** Shopping, buy, shop. */
export const CartIcon: Icon = (props) => svg(d.cart, props, false, s.cart);
/** Shopping, buy, shop. */
export const BagIcon: Icon = (props) => svg(d.bag, props);
/** Payment, pay, billing. */
export const CreditCardIcon: Icon = (props) => svg(d.creditCard, props, false, s.creditCard);
/** Invoice, bill, payment. */
export const ReceiptIcon: Icon = (props) => svg(d.receipt, props, false, s.receipt);
/** Delivery, shipping. */
export const TruckIcon: Icon = (props) => svg(d.truck, props, false, s.truck);
/** Present, reward. */
export const GiftIcon: Icon = (props) => svg(d.gift, props, false, s.gift);
/** Work, job, business. */
export const BriefcaseIcon: Icon = (props) => svg(d.briefcase, props, false, s.briefcase);
/** Company, office, organization. */
export const BuildingIcon: Icon = (props) => svg(d.building, props, false, s.building);
/** Graph, statistics, analytics, report. */
export const ChartBarIcon: Icon = (props) => svg(d.chartBar, props, false, s.chartBar);
/** Graph, statistics, analytics, trend. */
export const ChartLineIcon: Icon = (props) => svg(d.chartLine, props);
/** Graph, statistics, share. */
export const ChartPieIcon: Icon = (props) => svg(d.chartPie, props);
/** Growth, increase. */
export const TrendingUpIcon: Icon = (props) => svg(d.trendingUp, props);
/** Decline, decrease, loss. */
export const TrendingDownIcon: Icon = (props) => svg(d.trendingDown, props);
/** Goal, aim, objective, focus. */
export const TargetIcon: Icon = (props) => svg(d.target, props, false, s.target);
/** Pulse, health, monitor. */
export const ActivityIcon: Icon = (props) => svg(d.activity, props);
/** Fast, lightning, power, action. */
export const ZapIcon: Icon = (props) => svg(d.zap, props);
/** Idea, tip, hint. */
export const LightbulbIcon: Icon = (props) => svg(d.lightbulb, props);
/** Prize, medal, badge, best. */
export const AwardIcon: Icon = (props) => svg(d.award, props);
