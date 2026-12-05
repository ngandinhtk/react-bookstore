import {parseCsv, mapRows} from './catalog.js';

const descriptions = {
  3: 'Cuốn sách gợi mở cách dùng ngôn từ để giao tiếp và truyền đạt ý tưởng rõ ràng, thuyết phục hơn trong đời sống.',
  4: 'DaiGo chia sẻ góc nhìn và phương pháp rèn luyện sự tập trung, giúp quản lý sự chú ý tốt hơn trong công việc và sinh hoạt.',
  6: 'Lời nhắn nhủ về việc trân trọng cơ hội sống, tin vào bản thân và theo đuổi một cuộc đời ý nghĩa.',
  7: 'Giải thích cách các nền tảng kết nối nhiều nhóm người dùng để tạo giá trị, cùng những chiến lược xây dựng và phát triển mô hình kinh doanh này.',
  9: 'Giới thiệu cách tiếp cận mới để tạo không gian thị trường và cơ hội phát triển, tiếp nối tư duy Đại dương xanh.',
  10: 'Khảo luận lịch sử về tâm lý và xã hội Việt Nam thời thuộc địa. Nên đọc trong bối cảnh lịch sử và với góc nhìn phê phán.',
  12: 'Giới thiệu các dấu hiệu trong lời nói và hành vi để hiểu hơn về suy nghĩ, cảm xúc của người đối diện và cải thiện giao tiếp.',
  13: 'Tự truyện về hành trình lập nghiệp của Vikrom Kromadit, chia sẻ trải nghiệm vượt khó và xây dựng doanh nghiệp.',
  15: 'Hồi ký của Nina Riggs về cuộc sống, gia đình và cách đối diện với bệnh tật, được kể bằng giọng văn chân thực, giàu suy ngẫm.',
  16: 'Cuốn sách tổng hợp những bài học gắn với hành trình của Steve Jobs, tập trung vào sáng tạo, kiên trì và tư duy lãnh đạo.',
  19: 'Cal Newport đề xuất cách làm việc sâu, tập trung vào nhiệm vụ quan trọng và giảm xao nhãng để nâng cao chất lượng công việc.',
  20: 'Hướng dẫn xây dựng và tiếp thị thương hiệu trên TikTok, từ nội dung đến cách tiếp cận người xem và đo lường hiệu quả.',
  24: 'Giới thiệu thực hành chú tâm vào hiện tại, quan sát suy nghĩ và cảm xúc để tìm sự bình an trong đời sống thường ngày.',
  25: 'Hướng dẫn ứng dụng ChatGPT vào công việc và học tập, từ cách đặt yêu cầu đến khai thác công cụ cho các tác vụ thực tế.',
  29: 'Gợi mở suy ngẫm về bản sắc cá nhân và những yếu tố định hình cách mỗi người hiểu về chính mình, thuộc về cộng đồng.',
  33: 'Hồi ký về những thử thách trong kinh doanh và cách nhìn nhận thất bại như cơ hội để tiếp tục tiến lên.',
  34: 'Cuộc đối thoại xoay quanh tư duy lãnh đạo, quản trị và hành trình phát triển Singapore qua góc nhìn của Lý Quang Diệu.',
  35: 'Nhập môn triết học qua những câu hỏi và ý tưởng nền tảng, giúp người đọc bước đầu tiếp cận các trường phái tư tưởng.',
  38: 'Khám phá những tư tưởng và quyết sách lớn của Lý Quang Diệu về chính trị, quản trị và phát triển Singapore.',
  39: 'Bàn về cách nhận diện và quản lý cảm xúc, tránh để cảm xúc nhất thời cản trở mục tiêu và thành công.',
  42: 'Giới thiệu tư duy tài chính của Robert Kiyosaki, phân biệt cách nhìn về tài sản, thu nhập và quản lý tiền bạc.',
  47: 'Những chiêm nghiệm về cảm xúc, tình yêu thương và sự bình yên nội tâm, khuyến khích người đọc hiểu mình và sống tỉnh thức.',
  48: 'Tập hợp cuộc phỏng vấn với các nhà giao dịch, chia sẻ chiến lược, quyết định và bài học từ thị trường chứng khoán.',
  49: 'Phân tích nguyên tắc đầu tư giá trị của Warren Buffett, từ cách đánh giá doanh nghiệp đến tư duy dài hạn.',
  50: 'Những suy ngẫm dành cho người trẻ về trưởng thành, đối diện thử thách và tìm hướng đi riêng trong cuộc sống.',
  51: 'Trình bày bốn nguyên tắc sống về lời nói, niềm tin, giao tiếp và cách nhìn nhận hành động của người khác.',
  53: 'Josh Davis đưa ra phương pháp sắp xếp thời gian và năng lượng, giúp tận dụng những khoảng làm việc hiệu quả trong ngày.',
  54: 'Gợi ý cách sống chậm, chăm sóc tinh thần và tìm sự cân bằng trước áp lực thường nhật.',
  55: 'Cuốn sách bàn về cách nuôi dạy con bằng tình yêu thương đi cùng kỷ luật, khuyến khích trẻ tự lập và có trách nhiệm.',
  58: 'Những gợi ý và câu chuyện về cách dùng sự hài hước để cải thiện giao tiếp, ứng xử linh hoạt và làm nhẹ bớt căng thẳng.',
  62: 'Giới thiệu khái niệm đứa trẻ bên trong và cách nhận diện tổn thương cảm xúc, hướng đến quá trình tự thấu hiểu và chữa lành.',
  64: 'Gợi ý những nguyên tắc nuôi dạy con hướng đến sự vui vẻ, an toàn cảm xúc và phát triển lành mạnh.',
  65: 'Cuốn đầu tiên trong bộ Dạy con làm giàu, giới thiệu tư duy tài chính cơ bản và cách trò chuyện với trẻ về tiền bạc.',
  66: 'Tiếp nối bộ Dạy con làm giàu với những câu chuyện và bài học về tư duy tài chính, sự chủ động và lựa chọn nghề nghiệp.',
  69: 'Tập tiếp theo của loạt ghi chép pháp y, xoay quanh công việc giám định và các vụ việc được nhìn từ góc độ pháp y.',
  73: 'Những lời nhắn về việc ghi nhận nỗ lực của bản thân và trân trọng hiện tại sau những cố gắng thường ngày.',
  75: 'Câu chuyện về những cảm xúc khó gọi tên và góc khuất nội tâm của người trẻ, gợi suy ngẫm về sự cô đơn và sẻ chia.',
  76: 'Giải thích trạng thái “flow” — khi ta tập trung sâu và hòa mình vào hoạt động — cùng những điều kiện giúp trải nghiệm ấy xuất hiện.',
  77: 'Phân tích toàn cầu hóa và cách công nghệ kết nối các nền kinh tế, cộng đồng và thị trường trên thế giới.',
  78: 'Tiểu thuyết trinh thám công nghệ xoay quanh mật mã, an ninh thông tin và cuộc chạy đua giải mã bí mật.',
  79: 'Tiểu thuyết phiêu lưu kinh điển về Edmond Dantès, hành trình báo thù, công lý và lòng vị tha.',
  80: 'Tiểu thuyết lịch sử kể về tuổi thơ và quá trình hình thành nhân cách của Nguyễn Sinh Cung, sau này là Chủ tịch Hồ Chí Minh.',
  81: 'Khảo cứu lịch sử loài người, từ nguồn gốc Homo sapiens đến những bước ngoặt xã hội và văn minh.',
};

const expectedDescriptionHeader = String.fromCodePoint(78, 7897, 105, 32, 100, 117, 110, 103, 32, 115, 225, 99, 104);
const expectedActiveStatus = String.fromCodePoint(273, 97, 110, 103, 32, 98, 225, 110);
const endpoint = process.env.GOOGLE_SHEETS_ORDER_URL;
const token = process.env.GOOGLE_SHEETS_ORDER_TOKEN;
if (!endpoint || !token) throw new Error('Sheets API credentials are not configured.');

const csvUrl = 'https://docs.google.com/spreadsheets/d/11Uxei5HoXZZEgdmTZDIEgiY1pRNKIPFzWp7rgS_4E0s/gviz/tq?tqx=out:csv&gid=0&range=A1:Z1002';
const csvResponse = await fetch(csvUrl, {signal: AbortSignal.timeout(20000)});
if (!csvResponse.ok) throw new Error(`Public catalog fetch failed: HTTP ${csvResponse.status}`);
const books = mapRows(parseCsv(await csvResponse.text())).filter(book => book.productType === 'book');
if (books.length !== Object.keys(descriptions).length) {
  throw new Error(`Catalog changed: expected ${Object.keys(descriptions).length} books, found ${books.length}. No updates made.`);
}

async function listRows() {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({sheet: 'Book Manage', action: 'list', token}),
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json();
  if (!response.ok || data.ok !== true) throw new Error(`Sheets list failed: HTTP ${response.status}`);
  return data;
}

const before = await listRows();
const headers = before.headers;
if (headers.length < 10 || headers[8].normalize('NFC') !== expectedDescriptionHeader) {
  throw new Error('Sheet column layout changed. No updates made.');
}
const statusHeader = headers[9];
const titleHeader = headers[3];
const apiRows = new Map(before.rows.map(row => [row.row, row]));
for (const book of books) {
  const row = apiRows.get(book.sheetRow);
  if (!row || row.values[titleHeader]?.trim().normalize('NFC') !== book.title.normalize('NFC')) {
    throw new Error(`Catalog row ${book.sheetRow} no longer matches. No updates made.`);
  }
  if (row.values[statusHeader]?.trim().normalize('NFC').toLowerCase() !== expectedActiveStatus) {
    throw new Error(`Catalog row ${book.sheetRow} is no longer marked for sale. No updates made.`);
  }
  if (!Object.hasOwn(descriptions, book.sheetRow)) {
    throw new Error(`Missing description for row ${book.sheetRow}. No updates made.`);
  }
}
if (Object.keys(descriptions).some(row => !books.some(book => book.sheetRow === Number(row)))) {
  throw new Error('Description list contains a row that is not an active book. No updates made.');
}

const verifyOnly = process.argv.includes('--verify-only');
if (!process.argv.includes('--write') && !verifyOnly) {
  console.log(JSON.stringify({mode: 'dry-run', activeBooks: books.length, firstRow: books[0].sheetRow, lastRow: books.at(-1).sheetRow}));
  process.exit(0);
}

if (!verifyOnly) {
  for (const book of books) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        sheet: 'Book Manage',
        action: 'update',
        row: book.sheetRow,
        values: {[headers[8]]: descriptions[book.sheetRow]},
        token,
      }),
      signal: AbortSignal.timeout(20000),
    });
    const result = await response.json();
    if (!response.ok || result.ok !== true || result.row !== book.sheetRow) {
      throw new Error(`Update failed for row ${book.sheetRow}: HTTP ${response.status}`);
    }
  }
}

const after = await listRows();
const verifiedRows = new Map(after.rows.map(row => [row.row, row]));
const failed = books.filter(book => verifiedRows.get(book.sheetRow)?.values[headers[8]]?.normalize('NFC') !== descriptions[book.sheetRow].normalize('NFC'));
if (failed.length) throw new Error(`Verification failed for ${failed.length} row(s): ${failed.map(book => book.sheetRow).join(', ')}`);
console.log(JSON.stringify({mode: verifyOnly ? 'verified-existing' : 'written-and-verified', updated: verifyOnly ? 0 : books.length, verified: books.length}));
