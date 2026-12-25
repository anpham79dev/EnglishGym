// 15 thẻ ngữ pháp và 60 câu luyện nói, viết sẵn. 9 bài còn lại nằm ở content/lessons/16.json đến 24.json.
export const CORE_RULES = [
    {
        "name": "Câu nào cũng phải có chủ ngữ và động từ.",
        "detail": "Tiếng Việt nói “Hôm nay mệt” được, tiếng Anh phải là “I am tired today”."
    },
    {
        "name": "Mỗi vế câu chỉ có một động từ được chia.",
        "detail": "“I am work” sai vì có cả “am” lẫn “work”. Đúng là “I work” hoặc “I am working”."
    },
    {
        "name": "Động từ cho biết thời gian.",
        "detail": "Tiếng Việt thêm “đã, đang, sẽ”, tiếng Anh đổi dạng động từ hoặc thêm từ đứng trước nó: worked, am working, will work."
    },
    {
        "name": "Mỗi chỗ trong câu cần đúng loại từ.",
        "detail": "Sau a, the, my, your là danh từ, có thể thêm tính từ đứng trước danh từ đó. Tả cách làm một việc thì dùng trạng từ. “I need your explain” phải là “I need your explanation”. “He works careful” phải là “He works carefully”."
    }
]

export const WORD_TYPES = [["Danh từ (người, vật, việc)","tion, ment, ness, er","solution, improvement, developer"],["Động từ (hành động)","Thường là từ gốc của cả họ","solve, improve, develop"],["Tính từ (tả danh từ)","ful, ive, able, al","useful, effective, technical"],["Trạng từ (tả hành động)","ly","quickly, clearly, carefully"]]

// Số bài 1 đến 15 trùng số đề.
export const LESSON_GROUPS = [["Gốc câu",[16,17,18]],["Danh từ",[3,19,20]],["Thì",[1,2,8,5,6,7,11,21]],["Động từ và cách tả",[4,9,22,23,12]],["Ghép câu",[10,13,14,15,24]]]

export const EXTRA_LESSON_NAMES = {
    "16": "Từ loại và bốn quy tắc gốc",
    "17": "Đại từ: I, me, my, mine",
    "18": "Câu hỏi với what, where, when, why, how",
    "19": "Some, any, much, many",
    "20": "Giới từ chỉ nơi chốn",
    "21": "Used to",
    "22": "Từ chỉ mức thường xuyên",
    "23": "Too và enough",
    "24": "Kể lại lời người khác"
}

export const SPARE_TOPICS = [
    [
        "Một lần trễ hạn hoặc hiểu sai yêu cầu",
        "a time I missed a deadline or misunderstood a request"
    ],
    [
        "Muốn làm gì trong 2 năm tới",
        "what I want to do in the next two years"
    ],
    [
        "Vì sao chọn công nghệ này mà không chọn cái kia",
        "why I chose one technology over another"
    ],
    [
        "Góp ý code cho đồng nghiệp",
        "giving code review feedback to a teammate"
    ],
    [
        "Một món ăn và cách nấu",
        "a dish and how to cook it"
    ]
]

export const CARDS = [
    {
        "id": 1,
        "name": "To be và hiện tại đơn",
        "en": "introducing myself",
        "formula": "I am, you are, he is + nghề hoặc tính chất. I work, I live, I study + phần còn lại.",
        "usage": "nói điều đang đúng về mình.",
        "pitfall": "“I am work at a company” phải là “I work at a company”. “I am developer” phải là “I am a developer”.",
        "examples": [
            [
                "Tôi là lập trình viên web.",
                "I am a web developer."
            ],
            [
                "Tôi làm việc ở một công ty Nhật.",
                "I work at a Japanese company."
            ],
            [
                "Tôi thích làm web.",
                "I like making websites."
            ],
            [
                "Tiếng Anh của tôi chưa tốt lắm, nhưng ngày nào tôi cũng học.",
                "My English is not very good, but I study every day."
            ]
        ],
        "focus": "present simple with be and common verbs (I am, I work)",
        "link": [
            [
                "Present simple: to be",
                "https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2/present-simple-be"
            ]
        ]
    },
    {
        "id": 2,
        "name": "He/she, phủ định, câu hỏi",
        "en": "my job and a working day",
        "formula": "he, she, it + động từ thêm s, vài từ thêm es như goes, riêng have đổi thành has. Phủ định là I don’t work, he doesn’t work. Câu hỏi là Do you work? Does he work?",
        "usage": "nói việc lặp lại. Hay đi với always, usually, sometimes.",
        "pitfall": "“My boss like it” phải là “My boss likes it”. “He doesn’t likes” phải là “He doesn’t like”, vì đã có does thì động từ không thêm s nữa.",
        "examples": [
            [
                "Tôi thường bắt đầu làm lúc 8 giờ.",
                "I usually start work at eight."
            ],
            [
                "Sếp tôi kiểm tra code mỗi ngày.",
                "My boss checks the code every day."
            ],
            [
                "Tôi không làm việc vào Chủ Nhật.",
                "I don’t work on Sundays."
            ],
            [
                "Bạn dùng công cụ nào mỗi ngày?",
                "What tools do you use every day?"
            ]
        ],
        "focus": "present simple with he/she/it, negatives and questions (works, don't, does)",
        "link": [
            [
                "Present simple",
                "https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2/present-simple"
            ]
        ]
    },
    {
        "id": 3,
        "name": "There is, số nhiều, a và the",
        "en": "the place where I live, or my hometown",
        "formula": "there is + một thứ, there are + nhiều thứ. Nói về một thứ đếm được thì phải có a, an, the, my hoặc this đứng trước. Nói về nhiều thứ thì thêm s.",
        "usage": "kể ở một nơi có gì. Nhắc lần đầu dùng a, nhắc lại dùng the.",
        "pitfall": "“Have a market near my house” phải là “There is a market near my house”. “Many shop” phải là “many shops”.",
        "examples": [
            [
                "Gần nhà tôi có một cái chợ.",
                "There is a market near my house."
            ],
            [
                "Trên đường này có nhiều quán cà phê.",
                "There are many coffee shops on this street."
            ],
            [
                "Chợ mở cửa lúc 5 giờ sáng.",
                "The market opens at five in the morning."
            ],
            [
                "Ở đây không có nhiều cây.",
                "There aren’t many trees here."
            ]
        ],
        "focus": "there is / there are, plural nouns, a / the",
        "link": [
            [
                "There is và there are",
                "https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2/using-there-there-are"
            ],
            [
                "a, an, the",
                "https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2-grammar/articles-a-an-the"
            ]
        ]
    },
    {
        "id": 4,
        "name": "Hai động từ đi liền nhau",
        "en": "my weekend",
        "formula": "want, need, plan + to + động từ. Enjoy, finish + động từ thêm ing. Like dùng được cả hai kiểu.",
        "usage": "nói sở thích, dự định, việc cần làm.",
        "pitfall": "“I want learn English” phải là “I want to learn English”. “I enjoy to play games” phải là “I enjoy playing games”.",
        "examples": [
            [
                "Tôi muốn ngủ thêm vào thứ Bảy.",
                "I want to sleep more on Saturday."
            ],
            [
                "Tôi thích chơi game với bạn.",
                "I enjoy playing games with my friends."
            ],
            [
                "Tôi cần dọn phòng.",
                "I need to clean my room."
            ],
            [
                "Tôi thường học xong trước bữa tối.",
                "I usually finish studying before dinner."
            ]
        ],
        "focus": "verb + to do and verb + doing (want to, need to, enjoy doing)",
        "link": [
            [
                "Verb + ing hoặc to",
                "https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2/verbs-followed-ing-or-infinitive"
            ]
        ]
    },
    {
        "id": 5,
        "name": "Quá khứ đơn",
        "en": "the time my team won a prize at a hackathon in 2023",
        "formula": "động từ thêm ed như joined, worked, hoặc đổi hẳn dạng như won, made. Be đổi thành was hoặc were.",
        "usage": "việc đã xong, thường có mốc như in 2023, yesterday, last week.",
        "pitfall": "“In 2023 we win” phải là “In 2023 we won”. “I was joined” phải là “I joined”.",
        "note": "15 động từ đổi dạng cần nhớ trước: be was/were, have had, do did, go went, get got, make made, take took, see saw, come came, know knew, think thought, say said, find found, write wrote, win won.",
        "examples": [
            [
                "Năm 2023 đội tôi tham gia một cuộc hackathon.",
                "In 2023, my team joined a hackathon."
            ],
            [
                "Chúng tôi làm một landing page.",
                "We made a landing page."
            ],
            [
                "Chúng tôi được giải nhì.",
                "We won second prize."
            ],
            [
                "Tôi rất vui và hơi bất ngờ.",
                "I was very happy and a little surprised."
            ]
        ],
        "focus": "past simple, regular and irregular verbs (joined, made, won, was)",
        "link": [
            [
                "Động từ thêm ed",
                "https://learnenglishteens.britishcouncil.org/grammar/a1-a2-grammar/past-simple-regular-verbs"
            ],
            [
                "động từ đổi dạng",
                "https://learnenglishteens.britishcouncil.org/grammar/a1-a2-grammar/past-simple-irregular-verbs"
            ]
        ]
    },
    {
        "id": 6,
        "name": "Quá khứ phủ định, câu hỏi, in on at",
        "en": "a trip I remember",
        "formula": "I didn’t + động từ gốc. Did you + động từ gốc? In đi với tháng và năm, on đi với ngày, at đi với giờ.",
        "usage": "kể chuyện không xảy ra hoặc hỏi lại chuyện đã qua.",
        "pitfall": "“I didn’t went” phải là “I didn’t go”, vì did đã báo quá khứ rồi. “In Monday” phải là “on Monday”.",
        "examples": [
            [
                "Chúng tôi đi vào tháng 4.",
                "We went in April."
            ],
            [
                "Chúng tôi không đặt phòng trước.",
                "We didn’t book a room in advance."
            ],
            [
                "Chúng tôi đến nơi lúc 6 giờ sáng.",
                "We arrived at six in the morning."
            ],
            [
                "Bạn có chụp nhiều ảnh không?",
                "Did you take many photos?"
            ]
        ],
        "focus": "past simple negatives and questions, in / on / at for time (didn't go, did you)",
        "link": [
            [
                "In, on, at chỉ thời gian",
                "https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2-grammar/prepositions-of-time-at-in-on"
            ]
        ]
    },
    {
        "id": 7,
        "name": "Đang làm thì chuyện khác xảy ra",
        "en": "a difficult bug I fixed",
        "formula": "was hoặc were + động từ thêm ing cho việc đang diễn ra. Việc chen vào dùng quá khứ đơn. Nối bằng when hoặc while.",
        "usage": "kể lúc đang làm gì thì gặp lỗi.",
        "pitfall": "“I was fix it” phải là “I was fixing it”. “While I test” phải là “While I was testing”.",
        "examples": [
            [
                "Tôi đang test thì trang bị sập.",
                "I was testing when the page crashed."
            ],
            [
                "Trong lúc đọc log, tôi thấy một request lạ.",
                "While I was reading the logs, I saw a strange request."
            ],
            [
                "Hai tab đang chạy cùng lúc.",
                "Two tabs were running at the same time."
            ],
            [
                "Tôi sửa một dòng và lỗi biến mất.",
                "I changed one line and the error disappeared."
            ]
        ],
        "focus": "past continuous with past simple (was testing when it crashed)",
        "link": [
            [
                "Past continuous và past simple",
                "https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2/past-continuous-past-simple"
            ]
        ]
    },
    {
        "id": 8,
        "name": "Đang làm và sẽ làm",
        "en": "my progress at work and where I am stuck",
        "formula": "am, is, are + động từ thêm ing cho việc đang làm. Will + động từ gốc cho lời hứa hoặc việc vừa quyết. Be going to + động từ gốc cho việc đã định sẵn.",
        "usage": "họp hằng ngày, nhắn tin cho trưởng nhóm.",
        "pitfall": "“I doing the login page” phải là “I am doing the login page”. “I will to finish” phải là “I will finish”.",
        "examples": [
            [
                "Tôi đang làm trang đăng nhập.",
                "I am working on the login page."
            ],
            [
                "Tôi đang kẹt ở phần thanh toán.",
                "I am stuck on the payment part."
            ],
            [
                "Tôi sẽ xong trước thứ Sáu.",
                "I will finish it before Friday."
            ],
            [
                "Chiều nay tôi định hỏi trưởng nhóm.",
                "I am going to ask the team leader this afternoon."
            ]
        ],
        "focus": "present continuous and future (am working on, will, be going to)",
        "link": [
            [
                "Present continuous",
                "https://learnenglishteens.britishcouncil.org/grammar/a1-a2-grammar/present-continuous"
            ],
            [
                "will và going to",
                "https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/future-forms-will-be-going-present-continuous"
            ]
        ]
    },
    {
        "id": 9,
        "name": "Can, should, have to, good at",
        "en": "my strengths and weaknesses",
        "formula": "can, should + động từ gốc. Have to + động từ gốc. Good at, bad at + động từ thêm ing.",
        "usage": "nói làm được gì, nên làm gì, bắt buộc phải làm gì.",
        "pitfall": "“I can to fix it” phải là “I can fix it”. “I am good at fix bugs” phải là “I am good at fixing bugs”.",
        "examples": [
            [
                "Tôi có thể học công cụ mới khá nhanh.",
                "I can learn new tools quite quickly."
            ],
            [
                "Tôi giỏi tìm lỗi.",
                "I am good at finding bugs."
            ],
            [
                "Tôi nên hỏi sớm hơn khi bị kẹt.",
                "I should ask earlier when I am stuck."
            ],
            [
                "Tôi phải luyện nói mỗi ngày.",
                "I have to practice speaking every day."
            ]
        ],
        "focus": "can / should / have to, good at + -ing",
        "link": [
            [
                "Have to, must, should",
                "https://learnenglishteens.britishcouncil.org/grammar/a1-a2-grammar/have-must-should-obligation-advice"
            ]
        ]
    },
    {
        "id": 10,
        "name": "Because, so, to",
        "en": "why I chose web development",
        "formula": "kết quả + because + lý do. Lý do + so + kết quả. To + động từ gốc để nói mục đích.",
        "usage": "giải thích lý do, rất hay gặp khi phỏng vấn.",
        "pitfall": "đừng dùng cả because và so trong một câu như “vì … nên” của tiếng Việt. “For get a job” phải là “to get a job”.",
        "examples": [
            [
                "Tôi chọn làm web vì thấy được kết quả nhanh.",
                "I chose web development because I could see results quickly."
            ],
            [
                "HTML dễ hiểu nên tôi bắt đầu từ đó.",
                "HTML was easy to understand, so I started there."
            ],
            [
                "Tôi học tiếng Anh để đọc tài liệu.",
                "I am learning English to read documentation."
            ],
            [
                "Tôi thích nghề này vì mỗi ngày một khác.",
                "I like this job because every day is different."
            ]
        ],
        "focus": "because, so, to + verb for purpose",
        "link": [
            [
                "And, but, so, because, although",
                "https://learnenglishteens.britishcouncil.org/grammar/a1-a2-grammar/conjunctions-or-so-because-although"
            ],
            [
                "to + động từ chỉ mục đích",
                "https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2/infinitive-purpose"
            ]
        ]
    },
    {
        "id": 11,
        "name": "Hiện tại hoàn thành",
        "en": "a project I built myself",
        "formula": "have hoặc has + dạng thứ ba của động từ. For + khoảng thời gian, since + mốc bắt đầu.",
        "usage": "việc đã làm mà không nói rõ lúc nào, hoặc việc bắt đầu từ trước và còn kéo dài. Có mốc như last month thì quay về quá khứ đơn.",
        "pitfall": "“I have built it last month” phải là “I built it last month”. “I work on it for two months” phải là “I have worked on it for two months”.",
        "note": "Dạng thứ ba: thường giống dạng thêm ed. Vài từ phải nhớ: built, made, done, written, seen, sent.",
        "examples": [
            [
                "Tôi đã làm ba web nhỏ.",
                "I have built three small web apps."
            ],
            [
                "Tôi làm dự án này được hai tháng rồi.",
                "I have worked on this project for two months."
            ],
            [
                "Tôi chưa viết xong phần test.",
                "I haven’t finished the tests yet."
            ],
            [
                "Tháng trước tôi viết lại giao diện.",
                "I rewrote the interface last month."
            ]
        ],
        "focus": "present perfect with for / since / yet (have built)",
        "link": [
            [
                "Present perfect",
                "https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/present-perfect"
            ]
        ]
    },
    {
        "id": 12,
        "name": "So sánh",
        "en": "using AI when I code",
        "formula": "từ ngắn thêm er + than, từ dài dùng more + từ đó + than. Hơn tất cả thì dùng the fastest, the most useful.",
        "usage": "so hai cách làm, hai công cụ, trước và sau.",
        "pitfall": "“more faster” phải là “faster”. “Good than” phải là “better than”.",
        "examples": [
            [
                "Viết code với AI nhanh hơn.",
                "Coding with AI is faster."
            ],
            [
                "Kiểm tra code của AI khó hơn tự viết.",
                "Reviewing AI code is harder than writing it myself."
            ],
            [
                "Code của tôi dễ đọc hơn trước.",
                "My code is easier to read than before."
            ],
            [
                "Đây là công cụ hữu ích nhất với tôi.",
                "This is the most useful tool for me."
            ]
        ],
        "focus": "comparatives and superlatives (faster than, more useful, the best)",
        "link": [
            [
                "So sánh hơn và nhất",
                "https://learnenglishteens.britishcouncil.org/grammar/a1-a2-grammar/comparative-superlative-adjectives"
            ]
        ]
    },
    {
        "id": 13,
        "name": "Who và that",
        "en": "a movie, a game or a book I like",
        "formula": "người + who + động từ. Vật + that + động từ. Nếu người khác làm việc đó thì vật + that + người làm + động từ, như the book that I read.",
        "usage": "nói rõ người nào, vật nào trong một câu thay vì hai câu rời.",
        "pitfall": "“A game it has many characters” phải là “a game that has many characters”.",
        "examples": [
            [
                "Đó là một game có nhiều nhân vật.",
                "It is a game that has many characters."
            ],
            [
                "Nhân vật chính là một người bị mất trí nhớ.",
                "The main character is a man who lost his memory."
            ],
            [
                "Tôi thích những phim có kết thúc bất ngờ.",
                "I like movies that have a surprise ending."
            ],
            [
                "Cuốn sách tôi đọc tuần trước khá ngắn.",
                "The book that I read last week is quite short."
            ]
        ],
        "focus": "relative clauses with who and that",
        "link": [
            [
                "Mệnh đề quan hệ",
                "https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/relative-clauses-defining-relative-clauses"
            ]
        ]
    },
    {
        "id": 14,
        "name": "Câu với if",
        "en": "explaining Vue to a beginner",
        "formula": "if + hiện tại đơn, vế kia cũng hiện tại đơn khi điều đó luôn đúng. If + hiện tại đơn, vế kia dùng will khi nói về kết quả sắp tới.",
        "usage": "giải thích cách một thứ hoạt động.",
        "pitfall": "“If the data will change” phải là “If the data changes”. Sau if không dùng will.",
        "examples": [
            [
                "Nếu dữ liệu đổi, Vue cập nhật trang.",
                "If the data changes, Vue updates the page."
            ],
            [
                "Nếu bạn biết HTML, bạn sẽ học Vue nhanh.",
                "If you know HTML, you will learn Vue quickly."
            ],
            [
                "Nếu component quá dài, tôi tách nó ra.",
                "If a component is too long, I split it."
            ],
            [
                "Nếu bạn quên lưu file, trang sẽ không đổi.",
                "If you forget to save the file, the page won’t change."
            ]
        ],
        "focus": "if sentences, zero and first conditional",
        "link": [
            [
                "Câu điều kiện",
                "https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/conditionals-zero-first-second"
            ]
        ]
    },
    {
        "id": 15,
        "name": "Câu bị động",
        "en": "how a request goes from the browser to the database",
        "formula": "am, is, are + dạng thứ ba của động từ. Chuyện quá khứ dùng was, were. Thêm by nếu cần nói ai làm.",
        "usage": "quan tâm chuyện gì xảy ra hơn là ai làm. Tài liệu kỹ thuật dùng rất nhiều.",
        "pitfall": "“The request is send” phải là “The request is sent”. “Data saved in the database” phải là “The data is saved in the database”.",
        "examples": [
            [
                "Request được gửi tới server.",
                "The request is sent to the server."
            ],
            [
                "Route được Laravel kiểm tra trước.",
                "The route is checked by Laravel first."
            ],
            [
                "Dữ liệu được lưu trong database.",
                "The data is stored in the database."
            ],
            [
                "Kết quả được trả về dạng JSON.",
                "The result is returned as JSON."
            ]
        ],
        "focus": "passive voice (is sent, is stored, is returned)",
        "link": [
            [
                "Câu bị động",
                "https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/passives"
            ]
        ]
    }
]
