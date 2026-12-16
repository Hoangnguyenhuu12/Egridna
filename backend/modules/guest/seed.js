'use strict';

// Egridna: the sample content a guest account starts with, so a curious
// visitor sees every part of the app with something in it. Small on purpose,
// in the language the visitor chose, with dates relative to now.

const dayMs = 24 * 60 * 60 * 1000;
const at = (days, hour = 9) => {
    const d = new Date(Date.now() + days * dayMs);
    d.setHours(hour, 0, 0, 0);
    return d;
};

const CONTENT = {
    vi: {
        areas: [
            ['Học tập', 'Môn học, bài tập, kỳ thi'],
            ['Cá nhân', 'Sức khoẻ, nhà cửa, tiền bạc'],
        ],
        tags: ['gấp', 'nhanh', 'đọc'],
        projects: [
            ['Ôn thi cuối kỳ', 'Học tập', 'Lịch ôn và bài tập từng môn'],
            ['Dọn phòng cuối tuần', 'Cá nhân', 'Từng góc một, không vội'],
        ],
        // [name, project, dueInDays (null = no date), priority, status, tags]
        tasks: [
            ['Làm đề cương môn Toán', 'Ôn thi cuối kỳ', 0, 2, 1, ['gấp']],
            ['Ôn chương 3 Vật lý', 'Ôn thi cuối kỳ', 1, 1, 0, []],
            ['Nộp bài tập nhóm', 'Ôn thi cuối kỳ', -1, 2, 0, ['gấp']],
            ['Mượn sách ở thư viện', 'Ôn thi cuối kỳ', 3, 0, 0, ['đọc']],
            ['Gấp quần áo', 'Dọn phòng cuối tuần', 0, 0, 0, ['nhanh']],
            ['Lau bàn học', 'Dọn phòng cuối tuần', 2, 0, 0, ['nhanh']],
            ['Uống đủ 2 lít nước', null, 0, 1, 0, []],
            ['Gọi điện cho bà', null, 1, 1, 0, []],
            ['Đọc 10 trang sách', null, null, 0, 0, ['đọc']],
            ['Thanh toán tiền điện', null, -2, 1, 2, []],
        ],
        notes: [
            [
                'Mẹo dùng Egridna',
                null,
                'Bấm vào một công việc để sửa. Đánh dấu xong để nhận xu, rồi đổi xu lấy phần thưởng.\n\n- Hộp thư đến: ghi nhanh mọi ý tưởng\n- Hôm nay: những việc cần làm hôm nay\n- Dự án: gom các việc cùng mục đích',
            ],
            [
                'Lịch ôn thi',
                'Ôn thi cuối kỳ',
                'Thứ Hai: Toán\nThứ Tư: Vật lý\nThứ Sáu: làm đề tổng hợp',
            ],
        ],
        inbox: ['Tìm hiểu khoá học tiếng Anh buổi tối', 'Mua sổ tay mới'],
    },
    en: {
        areas: [
            ['Study', 'Classes, homework, exams'],
            ['Personal', 'Health, home, money'],
        ],
        tags: ['urgent', 'quick', 'reading'],
        projects: [
            ['Final exam revision', 'Study', 'A plan for every subject'],
            ['Weekend room tidy', 'Personal', 'One corner at a time'],
        ],
        tasks: [
            [
                'Write the maths summary',
                'Final exam revision',
                0,
                2,
                1,
                ['urgent'],
            ],
            ['Revise physics chapter 3', 'Final exam revision', 1, 1, 0, []],
            [
                'Hand in the group project',
                'Final exam revision',
                -1,
                2,
                0,
                ['urgent'],
            ],
            [
                'Borrow the book from the library',
                'Final exam revision',
                3,
                0,
                0,
                ['reading'],
            ],
            ['Fold the laundry', 'Weekend room tidy', 0, 0, 0, ['quick']],
            ['Wipe the desk', 'Weekend room tidy', 2, 0, 0, ['quick']],
            ['Drink 2 litres of water', null, 0, 1, 0, []],
            ['Call grandma', null, 1, 1, 0, []],
            ['Read 10 pages', null, null, 0, 0, ['reading']],
            ['Pay the electricity bill', null, -2, 1, 2, []],
        ],
        notes: [
            [
                'Getting around Egridna',
                null,
                'Click a task to edit it. Mark it done to earn coins, then spend them on rewards.\n\n- Inbox: jot down anything\n- Today: what needs doing today\n- Projects: tasks that share a goal',
            ],
            [
                'Revision plan',
                'Final exam revision',
                'Monday: maths\nWednesday: physics\nFriday: a full practice paper',
            ],
        ],
        inbox: ['Look into an evening English class', 'Buy a new notebook'],
    },
};

async function seedGuestData(userId, models, language = 'vi') {
    const c = CONTENT[language] || CONTENT.vi;
    const { Area, Project, Task, Note, Tag, InboxItem } = models;

    const areas = {};
    for (const [name, description] of c.areas) {
        areas[name] = await Area.create({ name, description, user_id: userId });
    }

    const tags = {};
    for (const name of c.tags) {
        tags[name] = await Tag.create({ name, user_id: userId });
    }

    const projects = {};
    for (const [name, area, description] of c.projects) {
        projects[name] = await Project.create({
            name,
            description,
            area_id: areas[area]?.id || null,
            user_id: userId,
        });
    }

    for (const [name, project, due, priority, status, taskTags] of c.tasks) {
        const task = await Task.create({
            name,
            user_id: userId,
            project_id: project ? projects[project].id : null,
            due_date: due === null ? null : at(due),
            priority,
            status,
            completed_at: status === 2 ? at(-1, 17) : null,
        });
        if (taskTags.length) {
            await task.setTags(taskTags.map((t) => tags[t].id));
        }
    }

    for (const [title, project, content] of c.notes) {
        await Note.create({
            title,
            content,
            user_id: userId,
            project_id: project ? projects[project].id : null,
        });
    }

    for (const content of c.inbox) {
        await InboxItem.create({
            content,
            user_id: userId,
            status: 'added',
            source: 'manual',
        });
    }
}

module.exports = { seedGuestData };
