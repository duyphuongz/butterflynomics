import { costsContent } from '@/features/admin/costsContent'
import { useLanguage } from '@/hooks/useLanguage'
import { budgetTitle } from './title'

export const vi = {
  title: budgetTitle.vi,
  summary: (month: number, spent: string, forecast: string | null) =>
    `Tháng ${month} đã tốn ${spent}, ` +
    (forecast ? `dự báo ${forecast}` : 'chưa đủ dữ liệu để dự báo'),

  pause: 'Ngừng tự phân tích ngay',
  resume: 'Bật lại tự phân tích',
  pauseQuestion: 'Ngừng tự phân tích ngay?',
  pauseAbout: 'Có tác dụng liền, không cần bấm lưu. Bật lại lúc nào cũng được.',
  pauseEffect:
    'Tin nóng chỉ còn danh sách. Người dùng vẫn gửi bài được, bài đang chạy vẫn làm xong.',
  pauseConfirm: 'Ngừng ngay',
  cancel: 'Hủy',
  pausedNotice: 'Đang ngừng tự phân tích. Tin nóng chỉ còn danh sách, người dùng vẫn gửi bài được.',
  resumed: 'Đã bật lại. Tin nóng sẽ được phân tích từ lượt tới.',
  resumedBlocked: (rung: string) =>
    `Đã bỏ ngừng bằng tay, nhưng mức "${rung}" đã chạm nên hệ thống vẫn chưa tự phân tích.`,
  toggleFailed: 'Không đổi được. Thử lại.',

  spending: 'Mức chi',
  spendingNote:
    'Trần mỗi ngày chặn bài của mọi người dùng khi chạm trần, để một ngày bất thường không ăn hết cả tháng.',
  fields: {
    monthlyUsd: () => 'Ngân sách mỗi tháng',
    extraUsd: (month: number) => `Cộng thêm riêng tháng ${month}`,
    dailyUsd: () => 'Trần mỗi ngày',
    autoAnalysesPerDay: () => 'Tự phân tích mỗi ngày',
    userAnalysesPerDay: () => 'Mỗi người dùng mỗi ngày',
  },
  help: {
    monthlyUsd: 'Lặp lại hằng tháng, tính từ ngày 1 theo giờ UTC.',
    extraUsd: 'Dùng khi cần mở thêm. Tháng sau tự về 0.',
    autoAnalysesPerDay: 'Số tin nóng hệ thống tự phân tích.',
    userAnalysesPerDay: 'Số bài một người được gửi, áp dụng cho gói Miễn phí.',
  },
  peak: (amount: string, date: string) => `Ngày tốn nhất tháng này: ${amount}, ngày ${date}.`,
  noSpend: 'Tháng này chưa tốn gì.',
  items: (() => 'bài') as (count: number) => string,
  range: (min: number, max: number) => `Nhập số từ ${min} đến ${max}.`,
  order: (percent: number) => `Phải từ ${percent}% trở lên, vì mức trước ở ${percent}%.`,

  rungsNote: 'Hệ thống tự làm khi chạm từng mức. Sang tháng mới thì tự gỡ.',
  rungNotes: {
    WARN: 'Hiện cảnh báo ở trang Tổng quan hệ thống. Không dừng gì.',
    STOP_AUTO: 'Tin nóng chỉ còn danh sách. Người dùng vẫn gửi bài được.',
    STOP_ALL:
      'Chỉ người dùng gói Miễn phí bị ngừng gửi bài và không bị trừ lượt; người trả tiền vẫn gửi được. Bài đang chạy vẫn xong.',
  },
  percentUnit: '% ngân sách',
  percentLabel: (rung: string) => `${rung}: phần trăm ngân sách`,
  around: (date: string) => `Khoảng ${date}`,

  preview: 'Với mức đang nhập',
  previewNote: 'Tính lại ngay khi bạn sửa.',
  previewFix: 'Sửa các ô chưa đúng để xem.',
  previewFill: 'Nhập đủ các ô để xem.',
  compare: 'So với ngân sách',
  versus: 'Dự báo so với ngân sách',
  over: (amount: string) => `Vượt ${amount}`,
  left: (amount: string) => `Còn dư ${amount}`,
  autoLine: (count: number) => `Tự phân tích đủ ${count} bài mỗi ngày`,
  userLine: (count: number) => `Một người gửi đủ ${count} bài mỗi ngày`,
  monthly: (amount: string) => `Khoảng ${amount} mỗi tháng`,

  version: (version: number | null) => `Phiên bản ${version}`,
  kinds: { AUTO_PAUSE: 'Ngừng tự phân tích', AUTO_RESUME: 'Bật lại tự phân tích' },
  threshold: (rung: string) => `${rung}: ngưỡng`,
  on: 'Bật',
  off: 'Tắt',

  about: 'Áp dụng ngay sau khi lưu.',
  conflict: 'Ngân sách vừa được đổi ở nơi khác',
  loadNew: 'Tải bản mới',
  loadFailed: 'Không tải được bản mới. Thử lại.',
  failure: 'Không lưu được thay đổi. Thử lại.',
  saved: (version: number) => `Đã lưu phiên bản ${version}.`,
  restoreQuestion: 'Thay các ô đang sửa bằng cấu hình cũ?',
  overwrite: 'Khôi phục sẽ thay thế các thay đổi chưa lưu của bạn.',
  restored: 'Đã điền lại giá trị cũ. Xem lại rồi bấm lưu ở cuối trang.',
  unchanged: 'Cấu hình cũ giống bản đang dùng.',

  does: {
    WARN: 'hiện cảnh báo ở trang Tổng quan hệ thống',
    STOP_AUTO: 'ngừng tự phân tích tin nóng',
    STOP_ALL: 'ngừng nhận bài mới của người dùng gói Miễn phí, người trả tiền vẫn gửi được',
  },
  hitNote: (spent: string, rung: string, amount: string, does: string) =>
    `Tháng này đã tốn ${spent}, chạm mức "${rung}" mới là ${amount}, nên hệ thống sẽ ${does} ngay sau khi lưu.`,
  releasedRaised: (spent: string, rung: string, amount: string) =>
    `Mức "${rung}" lên ${amount}, cao hơn số đã tốn ${spent}, nên được gỡ ngay sau khi lưu.`,
  releasedOff: (spent: string, rung: string) =>
    `Tắt mức "${rung}" thì hệ thống gỡ nó ngay sau khi lưu, dù tháng này đã tốn ${spent}.`,
  stillPaused: 'Tự phân tích vẫn đang ngừng bằng tay.',
  noStop: (limit: string, daily: string) =>
    `Không còn mức nào chặn chi phí cả tháng (ngân sách ${limit}). Chỉ còn trần mỗi ngày ${daily}.`,
  dailyHit: (today: string, daily: string, time: string) =>
    `Hôm nay đã tốn ${today}, chạm trần ${daily}, nên ngừng nhận bài của mọi người dùng tới ${time} ngày mai.`,
  dailyBelowPeak: (daily: string, peak: string, date: string) =>
    `Trần ${daily} thấp hơn ngày tốn nhất tháng (${peak}, ngày ${date}), nên những ngày nhiều tin sẽ bị dừng sớm.`,
  dailyReleased: (daily: string, today: string) =>
    `Trần mới ${daily} cao hơn số đã tốn hôm nay (${today}), nên nhận bài lại ngay.`,
  autoCost: (count: number, amount: string) =>
    `Tự phân tích đủ ${count} bài mỗi ngày tốn khoảng ${amount} mỗi tháng.`,
  quotaLater: (time: string) =>
    `Số bài mỗi người áp dụng từ ${time} ngày mai. Lượt hôm nay giữ nguyên.`,
}

export const en: typeof vi = {
  title: budgetTitle.en,
  summary: (month, spent, forecast) =>
    `${spent} spent in month ${month}, ` +
    (forecast ? `forecast ${forecast}` : 'not enough data to forecast'),

  pause: 'Stop automatic analyses now',
  resume: 'Resume automatic analyses',
  pauseQuestion: 'Stop automatic analyses now?',
  pauseAbout: 'Takes effect immediately, without saving. You can resume at any time.',
  pauseEffect:
    'Hot news becomes a list only. Users can still submit articles, and running analyses finish.',
  pauseConfirm: 'Stop now',
  cancel: 'Cancel',
  pausedNotice:
    'Automatic analyses are stopped. Hot news is a list only; users can still submit articles.',
  resumed: 'Resumed. Hot news will be analyzed from the next run.',
  resumedBlocked: (rung) =>
    `The manual stop is off, but “${rung}” has been reached, so automatic analyses stay off.`,
  toggleFailed: 'Could not change it. Try again.',

  spending: 'Spending limits',
  spendingNote:
    'The daily cap stops submissions for all users when reached, so one unusual day cannot use up the whole month.',
  fields: {
    monthlyUsd: () => 'Monthly budget',
    extraUsd: (month) => `Extra for month ${month} only`,
    dailyUsd: () => 'Daily cap',
    autoAnalysesPerDay: () => 'Automatic analyses per day',
    userAnalysesPerDay: () => 'Per user per day',
  },
  help: {
    monthlyUsd: 'Repeats every month, counted from the 1st in UTC.',
    extraUsd: 'Use it to open up more. Returns to 0 next month.',
    autoAnalysesPerDay: 'How many hot stories the system analyzes by itself.',
    userAnalysesPerDay: 'Articles one person can submit, on the Free plan.',
  },
  peak: (amount, date) => `Most expensive day this month: ${amount}, on ${date}.`,
  noSpend: 'Nothing spent this month.',
  items: (count) => (count === 1 ? 'analysis' : 'analyses'),
  range: (min, max) => `Enter a number from ${min} to ${max}.`,
  order: (percent) => `Must be at least ${percent}%, the previous level.`,

  rungsNote: 'Automatic actions at each level. They are lifted when a new month starts.',
  rungNotes: {
    WARN: 'Shows a warning on the System overview. Stops nothing.',
    STOP_AUTO: 'Hot news becomes a list only. Users can still submit articles.',
    STOP_ALL:
      'Only Free plan users cannot submit and use no quota; paying users can still submit. Running analyses still finish.',
  },
  percentUnit: '% of budget',
  percentLabel: (rung) => `${rung}: percent of budget`,
  around: (date) => `Around ${date}`,

  preview: 'With these values',
  previewNote: 'Recalculated as you type.',
  previewFix: 'Fix the invalid fields to see this.',
  previewFill: 'Fill in every field to see this.',
  compare: 'Against the budget',
  versus: 'Forecast against budget',
  over: (amount) => `Over by ${amount}`,
  left: (amount) => `${amount} to spare`,
  autoLine: (count) => `${count} automatic ${count === 1 ? 'analysis' : 'analyses'} every day`,
  userLine: (count) => `One person submitting ${count} every day`,
  monthly: (amount) => `About ${amount} a month`,

  version: (version) => `Version ${version}`,
  kinds: { AUTO_PAUSE: 'Stopped automatic analyses', AUTO_RESUME: 'Resumed automatic analyses' },
  threshold: (rung) => `${rung}: threshold`,
  on: 'On',
  off: 'Off',

  about: 'Applies as soon as you save.',
  conflict: 'The budget has changed elsewhere',
  loadNew: 'Load latest version',
  loadFailed: 'Could not load the latest version. Try again.',
  failure: 'Could not save changes. Try again.',
  saved: (version) => `Saved version ${version}.`,
  restoreQuestion: 'Replace your edits with the earlier configuration?',
  overwrite: 'Restoring will overwrite your unsaved changes.',
  restored: 'Previous values restored. Review and save them at the bottom of the page.',
  unchanged: 'The previous configuration matches the current version.',

  does: {
    WARN: 'show a warning on the System overview',
    STOP_AUTO: 'stop analyzing hot news automatically',
    STOP_ALL: 'stop accepting new articles from Free plan users; paying users can still submit',
  },
  hitNote: (spent, rung, amount, does) =>
    `${spent} has been spent this month, reaching the new “${rung}” level of ${amount}, so the system will ${does} right after saving.`,
  releasedRaised: (spent, rung, amount) =>
    `“${rung}” moves to ${amount}, above the ${spent} spent, so it is lifted right after saving.`,
  releasedOff: (spent, rung) =>
    `Turning off “${rung}” lifts it right after saving, although ${spent} has been spent this month.`,
  stillPaused: 'Automatic analyses are still stopped manually.',
  noStop: (limit, daily) =>
    `No level will block monthly spending (budget ${limit}). Only the ${daily} daily cap remains.`,
  dailyHit: (today, daily, time) =>
    `${today} has been spent today, reaching the ${daily} cap, so submissions stop for all users until ${time} tomorrow.`,
  dailyBelowPeak: (daily, peak, date) =>
    `The ${daily} cap is below the most expensive day this month (${peak}, ${date}), so busy news days will stop early.`,
  dailyReleased: (daily, today) =>
    `The new ${daily} cap is above today’s ${today}, so submissions open again right away.`,
  autoCost: (count, amount) =>
    `${count} automatic ${count === 1 ? 'analysis' : 'analyses'} every day costs about ${amount} a month.`,
  quotaLater: (time) =>
    `The per-user limit applies from ${time} tomorrow. Today’s usage stays as it is.`,
}

export type BudgetCopy = typeof vi

/** Tên ba mức dùng chung với trang Chi phí. */
export function useBudgetCopy() {
  const language = useLanguage()
  return {
    t: { vi, en }[language],
    costs: costsContent[language],
    language,
  }
}
