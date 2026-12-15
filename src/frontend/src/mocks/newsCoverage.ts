import containers from '@/assets/news/containers.jpg'
import vessel from '@/assets/news/vessel.jpg'
import cargo from '@/assets/news/cargo.jpg'
import harbor from '@/assets/news/harbor.jpg'
import etched from '@/assets/news/etched.jpg'
import silicon from '@/assets/news/silicon.jpg'
import eccles from '@/assets/news/eccles.jpg'
import meeting from '@/assets/news/meeting.jpg'
import type { Language } from '@/hooks/useLanguage'
import type { HotCluster } from '@/types/workspace.types'

// Chỉ dùng cho ba cụm giả trong workspaceMock. Tiêu đề và thời gian là ví dụ,
// không gán cho tòa soạn thật. Ảnh theo chủ đề, nguồn ở assets/news/credits.md.
type Topic = {
  photos: string[]
  headlines: [vi: string, en: string][]
}

const topics: Record<string, Topic> = {
  'h-1': {
    photos: [containers, vessel, harbor, cargo],
    headlines: [
      [
        'Mỹ và EU mở đàm phán về điều chỉnh thuế đối ứng',
        'US and EU open talks on reciprocal tariff adjustments',
      ],
      [
        'Những mặt hàng nào có thể được đưa ra đàm phán trước?',
        'Which products could come up first in the talks?',
      ],
      [
        'Các cảng biển chuẩn bị thế nào khi thuế nhập khẩu thay đổi?',
        'How ports prepare for changes in import tariffs',
      ],
      [
        'Doanh nghiệp tính lại chi phí cho các lô hàng đang trên biển',
        'Businesses recalculate costs for shipments already at sea',
      ],
      ['Thuế đối ứng được tính như thế nào?', 'How reciprocal tariffs are calculated'],
      [
        'Từ cảng đến cửa hàng, chi phí nhập khẩu phát sinh ở đâu?',
        'Where import costs arise between the port and the store',
      ],
      [
        'Ô tô và linh kiện trong chương trình thương mại Mỹ – EU',
        'Cars and components on the US–EU trade agenda',
      ],
      [
        'Điều khoản nào trong hợp đồng quy định bên chịu thuế?',
        'Which contract terms determine who pays the duty?',
      ],
      ['Vì sao thời điểm thông quan lại quan trọng?', 'Why the date of customs clearance matters'],
      [
        'Đàm phán thuế quan có ý nghĩa gì với ngành thép?',
        'What tariff talks mean for steel producers',
      ],
      [
        'Chuỗi cung ứng xuyên Đại Tây Dương nhìn từ các cảng container',
        'Transatlantic supply chains through the lens of container ports',
      ],
      [
        'Nhà nhập khẩu nhỏ gặp khó gì khi biểu thuế thay đổi?',
        'Why changing tariff schedules challenge small importers',
      ],
      [
        'Hàng hóa quá cảnh có thuộc diện điều chỉnh thuế?',
        'Could the new rates affect goods in transit?',
      ],
      [
        'Quy tắc xuất xứ ảnh hưởng thế nào đến mức thuế?',
        'How rules of origin affect tariff rates',
      ],
      [
        'Chi phí vận chuyển và thuế nhập khẩu khác nhau ở đâu?',
        'How freight charges differ from import duties',
      ],
      [
        'Doanh nghiệp châu Âu cân nhắc thời điểm giao hàng sang Mỹ',
        'European exporters weigh timing for US deliveries',
      ],
      ['Hạn ngạch có thể thay thế một phần thuế quan không?', 'Could quotas replace some tariffs?'],
      [
        'Ngành nhôm theo dõi các điều khoản miễn trừ',
        'Aluminum producers watch for exemption clauses',
      ],
      [
        'Vì sao thuế cùng một mặt hàng có thể khác nhau giữa hai bờ Đại Tây Dương?',
        'Why the same product can face different tariffs across the Atlantic',
      ],
      [
        'Đơn hàng dài hạn trước khả năng thay đổi chính sách thuế',
        'Long-term orders face possible tariff changes',
      ],
      [
        'Thuế quan tác động đến giá bán lẻ qua những khâu nào?',
        'How tariffs feed into retail prices',
      ],
      [
        'Cách tra mã hàng trong biểu thuế nhập khẩu',
        'How to find a product code in a tariff schedule',
      ],
      [
        'Cảng trung chuyển giữ vai trò gì trong thương mại Mỹ – EU?',
        'The role of transshipment hubs in US–EU trade',
      ],
      ['Khi nào mức thuế mới có thể có hiệu lực?', 'When could adjusted duties take effect?'],
      [
        'Nhà sản xuất máy móc rà soát nguồn linh kiện nhập khẩu',
        'Machinery makers review imported components',
      ],
      ['Trị giá hải quan khác gì với giá trên hóa đơn?', 'Customs value versus invoice price'],
      [
        'Điều gì xảy ra với hàng gửi vào kho ngoại quan?',
        'What happens to goods placed in bonded warehouses?',
      ],
      [
        'Ngành thực phẩm cân nhắc chi phí bảo quản tại cảng',
        'Food exporters weigh storage costs at the port',
      ],
      [
        'Hồ sơ xin miễn thuế nhập khẩu cần những gì?',
        'What goes into an import duty exemption request?',
      ],
      [
        'Những tuyến vận tải nối các cảng Mỹ và châu Âu',
        'Shipping routes linking US and European ports',
      ],
      [
        'Thuế suất theo tỷ lệ và thuế cố định khác nhau thế nào?',
        'How percentage tariffs differ from fixed duties',
      ],
      [
        'Hợp đồng vận tải có điều chỉnh khi thuế đổi không?',
        'Can freight contracts adjust to tariff changes?',
      ],
      [
        'Vì sao doanh nghiệp theo dõi cả ngày ký và ngày áp dụng?',
        'Why businesses track both signing and implementation dates',
      ],
      [
        'Tác động của thuế linh kiện đến dây chuyền lắp ráp',
        'How component tariffs affect assembly lines',
      ],
      [
        'Nhà bán lẻ lên kế hoạch tồn kho trước vòng đàm phán',
        'Retailers plan inventories ahead of the talks',
      ],
      [
        'Sản phẩm làm từ nhiều quốc gia được xác định xuất xứ ra sao?',
        'Determining origin for products made in multiple countries',
      ],
      [
        'Thời gian chờ tại cảng ảnh hưởng gì đến tổng chi phí?',
        'How waiting at port affects landed costs',
      ],
      [
        'Thủ tục khai báo nào có thể thay đổi sau đàm phán?',
        'Which customs declarations could change after the talks?',
      ],
      [
        'Hàng mẫu và hàng thương mại có chịu cùng mức thuế?',
        'Are samples and commercial goods taxed alike?',
      ],
      [
        'Tại sao mỗi ngành có thể có thời gian chuyển tiếp khác nhau?',
        'Why transition periods may vary by industry',
      ],
      [
        'Chi phí nhập khẩu thiết bị công nghiệp gồm những khoản nào?',
        'Breaking down the cost of importing industrial equipment',
      ],
      [
        'Doanh nghiệp theo dõi các phụ lục trong thỏa thuận thuế quan',
        'Businesses track annexes to tariff agreements',
      ],
      [
        'Những điểm khác biệt giữa thuế quan và rào cản kỹ thuật',
        'How tariffs differ from technical trade barriers',
      ],
      [
        'Các nhà phân phối xử lý hàng tồn khi thuế thay đổi ra sao?',
        'How distributors manage inventory when duties change',
      ],
      [
        'Một vòng đàm phán thương mại thường diễn ra thế nào?',
        'What happens during a round of trade negotiations?',
      ],
      [
        'Bối cảnh của cuộc thảo luận thuế đối ứng giữa Mỹ và EU',
        'The background to US–EU reciprocal tariff talks',
      ],
    ],
  },
  'h-2': {
    photos: [etched, silicon],
    headlines: [
      [
        'Đề xuất hạn chế xuất khẩu thiết bị sản xuất chip',
        'New restrictions proposed on semiconductor equipment exports',
      ],
      [
        'Thiết bị nào nằm trong phạm vi kiểm soát xuất khẩu?',
        'Which tools could face export controls?',
      ],
      [
        'Vai trò của máy quang khắc trong sản xuất bán dẫn',
        'The role of lithography in semiconductor production',
      ],
      [
        'Nhà chế tạo chip rà soát hợp đồng bảo trì máy móc',
        'Chipmakers review equipment maintenance agreements',
      ],
      [
        'Vì sao công nghệ khắc chip cần giấy phép riêng?',
        'Why chip etching technology may need a separate license',
      ],
      [
        'Thiết bị đã qua sử dụng có thuộc diện hạn chế?',
        'Could restrictions cover used equipment?',
      ],
      [
        'Nguồn cung phụ tùng cho các nhà máy bán dẫn',
        'Spare parts supply for chip fabrication plants',
      ],
      [
        'Các tiêu chí kỹ thuật xác định nhóm máy bị kiểm soát',
        'Technical criteria for identifying controlled machinery',
      ],
      [
        'Dịch vụ sửa chữa xuyên biên giới gặp những yêu cầu nào?',
        'What requirements apply to cross-border repairs?',
      ],
      ['Từ tấm silicon đến con chip hoàn chỉnh', 'From a silicon wafer to a finished chip'],
      [
        'Phần mềm điều khiển máy sản xuất chip được quản lý ra sao?',
        'How controls apply to chipmaking software',
      ],
      [
        'Thủ tục cấp phép ảnh hưởng thế nào đến lịch giao máy?',
        'How licensing can affect delivery schedules',
      ],
      [
        'Thiết bị đo kiểm trong dây chuyền sản xuất bán dẫn',
        'Testing tools in semiconductor production lines',
      ],
      [
        'Khác biệt giữa thiết bị đóng gói và chế tạo chip',
        'How chip packaging tools differ from fabrication equipment',
      ],
      [
        'Ai chịu trách nhiệm xác minh người dùng cuối?',
        'Who verifies the end user of chipmaking tools?',
      ],
      [
        'Nhà máy bán dẫn lên kế hoạch thay thế thiết bị',
        'Semiconductor plants plan equipment replacement',
      ],
      ['Đề xuất mới có áp dụng cho đơn đặt hàng cũ?', 'Would the proposal cover existing orders?'],
      [
        'Hạn chế xuất khẩu có ý nghĩa gì với phòng nghiên cứu?',
        'What export restrictions could mean for research labs',
      ],
      [
        'Sự phụ thuộc của ngành bán dẫn vào máy móc chuyên dụng',
        'Why semiconductor production relies on specialized equipment',
      ],
      [
        'Các nhà cung ứng linh kiện theo dõi phạm vi miễn trừ',
        'Component suppliers look at the scope of exemptions',
      ],
      [
        'Thiết bị sản xuất chip thế hệ cũ có bị ảnh hưởng?',
        'Could controls affect older chip manufacturing equipment?',
      ],
      [
        'Vì sao nước xuất xứ của thiết bị lại quan trọng?',
        'Why the origin of chipmaking equipment matters',
      ],
      [
        'Bối cảnh của đề xuất kiểm soát thiết bị bán dẫn',
        'Background to the proposed controls on semiconductor tools',
      ],
    ],
  },
  'h-3': {
    photos: [eccles, meeting],
    headlines: [
      [
        'Fed thảo luận thời điểm điều chỉnh lãi suất tiếp theo',
        'Fed officials debate the timing of the next rate cut',
      ],
      [
        'Những dữ liệu việc làm Fed theo dõi trước kỳ họp',
        'The employment data the Fed watches before its meeting',
      ],
      [
        'Lạm phát dịch vụ ảnh hưởng thế nào tới quyết định lãi suất?',
        'How services inflation informs rate decisions',
      ],
      [
        'Vì sao Fed cân nhắc khoảng cách giữa các lần giảm lãi suất?',
        'Why the Fed weighs the gap between rate cuts',
      ],
      [
        'Lãi suất điều hành tác động đến chi phí vay sau bao lâu?',
        'How long policy rates take to affect borrowing costs',
      ],
      [
        'Biên bản họp cho biết gì về các ý kiến khác nhau tại Fed?',
        'What meeting minutes reveal about differing views at the Fed',
      ],
      [
        'Lịch công bố dữ liệu kinh tế trước phiên họp kế tiếp',
        'Economic releases ahead of the next policy meeting',
      ],
      [
        'Các thành viên ủy ban tiền tệ biểu quyết như thế nào?',
        'How monetary policy committee members vote',
      ],
      [
        'Vai trò của kỳ vọng lạm phát trong thảo luận chính sách',
        'How inflation expectations shape policy discussions',
      ],
    ],
  },
}

export function mockCoverage(story: HotCluster, updatedAt: string, language: Language) {
  const topic = topics[story.id]
  if (!topic || topic.headlines.length !== story.articleCount) return
  const first = Date.parse(story.firstSeenAt)
  const last = Date.parse(updatedAt)
  const interval = (last - first) / Math.max(1, story.articleCount - 1)
  return {
    cover: topic.photos[0],
    articles: topic.headlines.map(([vi, en], index) => ({
      title: language === 'vi' ? vi : en,
      source: (index % story.sourceCount) + 1,
      publishedAt: new Date(last - index * interval).toISOString(),
      image: topic.photos[index % topic.photos.length],
    })),
  }
}
