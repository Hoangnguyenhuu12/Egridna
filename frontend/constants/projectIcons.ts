// Egridna: the pictures a project can have, in the order the picker shows them.
// Each is a Twemoji file in public/twemoji and the words that suggest it.
// Earlier ones win, so places come before "trip" and "trip" before "weekend".
//
// Words of one word are matched as typed, accents and all ("cát" is not "cat").
// Phrases also match text typed without accents ("trung quoc").
const ICONS: [file: string, words: string][] = [
    [
        '1f1e8-1f1f3',
        'trung quốc, china, thượng hải, shanghai, bắc kinh, beijing, hàng châu, quảng châu, trương gia giới, tiếng trung, hsk',
    ],
    [
        '1f1ef-1f1f5',
        'nhật bản, đi nhật, tour nhật, japan, tokyo, osaka, kyoto, tiếng nhật, jlpt',
    ],
    ['1f1f0-1f1f7', 'hàn quốc, korea, seoul, busan, jeju, tiếng hàn, topik'],
    ['1f1f9-1f1fc', 'đài loan, taiwan, đài bắc, taipei'],
    ['1f1ed-1f1f0', 'hồng kông, hong kong, hongkong'],
    ['1f1f9-1f1ed', 'thái lan, thailand, bangkok, phuket, pattaya, chiang mai'],
    ['1f1f8-1f1ec', 'singapore'],
    ['1f1f2-1f1fe', 'malaysia, kuala lumpur'],
    ['1f1ee-1f1e9', 'indonesia, bali'],
    ['1f1f5-1f1ed', 'philippines, manila'],
    ['1f1f0-1f1ed', 'campuchia, cambodia, angkor'],
    ['1f1f1-1f1e6', 'nước lào, laos, luang prabang'],
    ['1f1ee-1f1f3', 'india, new delhi'],
    ['1f1eb-1f1f7', 'nước pháp, france, paris, tiếng pháp'],
    [
        '1f1ec-1f1e7',
        'nước anh, england, london, tiếng anh, english, ielts, toeic, toefl',
    ],
    ['1f1e9-1f1ea', 'nước đức, germany, berlin, tiếng đức'],
    ['1f1ee-1f1f9', 'nước ý, italy, rome, venice'],
    ['1f1ea-1f1f8', 'tây ban nha, spain, barcelona, madrid'],
    ['1f1e8-1f1ed', 'thụy sĩ, thuỵ sĩ, switzerland'],
    ['1f1f3-1f1f1', 'hà lan, netherlands, amsterdam'],
    ['1f1f7-1f1fa', 'nước nga, russia, moscow'],
    ['1f1f9-1f1f7', 'thổ nhĩ kỳ, istanbul'],
    ['1f1ea-1f1ec', 'ai cập, egypt'],
    ['1f1e6-1f1ea', 'dubai'],
    ['1f1fa-1f1f8', 'nước mỹ, đi mỹ, usa, america, new york'],
    ['1f1e8-1f1e6', 'canada'],
    ['1f1e6-1f1fa', 'nước úc, australia, sydney, melbourne'],
    ['1f1f3-1f1ff', 'new zealand'],
    [
        '1f1fb-1f1f3',
        'việt nam, vietnam, hà nội, sài gòn, đà nẵng, phú quốc, đà lạt, nha trang, hội an, hạ long, sa pa, sapa',
    ],
    ['1f3d6', 'bãi biển, đi biển, beach'],
    ['1f3d4', 'leo núi, hiking, trekking, mountain'],
    ['1f3d5', 'cắm trại, camping'],
    [
        '2708',
        'du lịch, tour, chuyến đi, chuyến bay, kỳ nghỉ, travel, trip, flight, vacation, holiday',
    ],
    ['1f9f3', 'đi chơi, hành lý, getaway, weekend, packing'],
    ['1f697', 'ô tô, lái xe, bằng lái, car, driving'],
    ['1f6f5', 'xe máy, phượt, motorbike'],
    ['1f6b2', 'xe đạp, bike, cycling'],
    ['1f382', 'sinh nhật, birthday'],
    ['1f48d', 'cưới, wedding'],
    ['1f476', 'em bé, baby'],
    ['1f384', 'noel, giáng sinh, christmas'],
    ['1f9e7', 'tết, năm mới, new year'],
    ['1f383', 'halloween'],
    ['1f381', 'quà, gift, gifts'],
    ['1f389', 'tiệc, liên hoan, sự kiện, party, event'],
    [
        '1f393',
        'tốt nghiệp, đại học, luận văn, khóa luận, khoá luận, thesis, graduation, university, college',
    ],
    ['1f52c', 'thí nghiệm, vật lý, hóa học, hoá học, science, physics, lab'],
    ['1f4d0', 'môn toán, học toán, math, maths'],
    [
        '1f4da',
        'ôn thi, kỳ thi, bài thi, môn học, học tập, học kỳ, ôn tập, exam, study, school, revision',
    ],
    ['1f4d6', 'đọc sách, reading, books'],
    ['1f4bb', 'lập trình, phần mềm, website, web, app, code, coding, software'],
    ['1f916', 'robot, chatbot'],
    ['1f4ca', 'báo cáo, dữ liệu, thuyết trình, report, data, presentation'],
    ['1f4e3', 'quảng cáo, truyền thông, marketing'],
    ['1f4bc', 'công việc, công ty, kinh doanh, work, business, startup, job'],
    ['1f3a5', 'phim, quay phim, video, youtube, film, movie'],
    ['1f4f7', 'chụp ảnh, photo, photos, photography'],
    ['1f3a8', 'thiết kế, mỹ thuật, vẽ, design, art, drawing, painting'],
    ['1f3b8', 'guitar, ghi ta'],
    ['1f3b9', 'piano'],
    ['1f3b5', 'âm nhạc, bài hát, music, song'],
    ['1f3ae', 'game, games'],
    ['26bd', 'bóng đá, football, soccer'],
    ['1f3c0', 'bóng rổ, basketball'],
    ['1f3f8', 'cầu lông, badminton'],
    ['1f3ca', 'bơi, swimming'],
    ['1f3c3', 'chạy bộ, running, marathon'],
    ['1f4aa', 'gym, tập luyện, thể dục, fitness, workout'],
    ['1f9d8', 'yoga, thiền, meditation'],
    ['1f957', 'giảm cân, ăn kiêng, diet, healthy'],
    ['1fa7a', 'sức khỏe, sức khoẻ, khám bệnh, health, doctor'],
    ['1f9b7', 'niềng răng, nha khoa, dentist, teeth'],
    ['1f373', 'nấu ăn, bếp, cooking, recipe, recipes'],
    ['1f9c1', 'làm bánh, baking'],
    ['2615', 'cà phê, cafe, coffee'],
    ['1f35c', 'ăn uống, nhà hàng, food, restaurant'],
    ['1f6d2', 'mua sắm, đi chợ, siêu thị, shopping, groceries'],
    ['1f9f9', 'dọn nhà, dọn dẹp, dọn phòng, cleaning, tidy, declutter'],
    ['1f4e6', 'chuyển nhà, chuyển phòng, moving'],
    ['1f528', 'sửa chữa, sửa nhà, repair, renovation, diy'],
    ['1f3e0', 'phòng trọ, nội thất, thuê nhà, mua nhà, home, house, apartment'],
    ['1f331', 'trồng cây, vườn, garden, gardening, plants'],
    ['1f436', 'thú cưng, cún, dog, puppy, pet'],
    ['1f431', 'mèo, cat, kitten'],
    ['1f4b0', 'tiết kiệm, tài chính, đầu tư, money, budget, savings, finance'],
    ['1f455', 'quần áo, thời trang, fashion, clothes'],
    ['1f484', 'làm đẹp, trang điểm, makeup, skincare, beauty'],
    ['270d', 'viết lách, viết truyện, blog, writing'],
    ['2764', 'tình nguyện, từ thiện, charity, volunteer'],
    ['1f46a', 'gia đình, family'],
    ['1f30d', 'môi trường, environment'],
    ['1f3af', 'mục tiêu, goal, goals'],
    ['1f4a1', 'ý tưởng, idea, ideas'],
    ['1f4dd', 'kế hoạch, plan, planning'],
    ['1f680', ''],
    ['2b50', ''],
    ['1f525', ''],
    ['26a1', ''],
    ['2728', ''],
    ['2600', ''],
    ['1f319', ''],
    ['1f308', ''],
    ['1f338', ''],
    ['1f340', ''],
    ['1f994', ''],
    ['1f98a', ''],
    ['1f43c', ''],
    ['1f430', ''],
    ['1f433', ''],
    ['1f98b', ''],
    ['1f355', ''],
    ['1f366', ''],
    ['1f9cb', ''],
    ['1f353', ''],
    ['1f349', ''],
    ['1f3c6', ''],
    ['1f451', ''],
    ['1f48e', ''],
    ['1f9e9', ''],
    ['1f3b2', ''],
    ['1f511', ''],
    ['1f4c1', ''],
];

export const PROJECT_ICONS = ICONS.map(([file]) => file);

const DEFAULT_ICON = '1f4c1';

const asWords = (text: string) =>
    ` ${text
        .normalize('NFC')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim()} `;

const withoutAccents = (text: string) =>
    text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

const RULES = ICONS.map(([file, words]) => ({
    file,
    words: words.split(', ').filter(Boolean).map(asWords),
}));

/** Pictures that fit the text, best first. */
export const suggestProjectIcons = (text: string): string[] => {
    const typed = asWords(text);
    const plain = withoutAccents(typed);
    // Text with accents says exactly what it means; only text typed without
    // any is matched loosely.
    const loose = typed === plain;
    return RULES.filter(({ words }) =>
        words.some(
            (word) =>
                typed.includes(word) ||
                (loose &&
                    word.trim().includes(' ') &&
                    plain.includes(withoutAccents(word)))
        )
    ).map(({ file }) => file);
};

/** The picture someone picked, else the one that fits the name, else a folder. */
export const projectIcon = (project: {
    name?: string | null;
    icon?: string | null;
}): string =>
    project.icon && PROJECT_ICONS.includes(project.icon)
        ? project.icon
        : (suggestProjectIcons(project.name ?? '')[0] ?? DEFAULT_ICON);

/** The emoji itself, which screen readers know by name. */
export const iconEmoji = (file: string) =>
    String.fromCodePoint(...file.split('-').map((code) => parseInt(code, 16)));
