// 15 thẻ ngữ pháp và 60 câu luyện nói, viết sẵn. 9 bài còn lại nằm ở kho/bai/16.json đến 24.json.
export const GOC = [
    {
        "ten": "Câu nào cũng phải có chủ ngữ và động từ.",
        "y": "Tiếng Việt nói “Hôm nay mệt” được, tiếng Anh phải là “I am tired today”."
    },
    {
        "ten": "Mỗi vế câu chỉ có một động từ được chia.",
        "y": "“I am work” sai vì có cả “am” lẫn “work”. Đúng là “I work” hoặc “I am working”."
    },
    {
        "ten": "Động từ cho biết thời gian.",
        "y": "Tiếng Việt thêm “đã, đang, sẽ”, tiếng Anh đổi dạng động từ hoặc thêm từ đứng trước nó: worked, am working, will work."
    },
    {
        "ten": "Mỗi chỗ trong câu cần đúng loại từ.",
        "y": "Sau a, the, my, your là danh từ, có thể thêm tính từ đứng trước danh từ đó. Tả cách làm một việc thì dùng trạng từ. “I need your explain” phải là “I need your explanation”. “He works careful” phải là “He works carefully”."
    }
]

export const LOAI_TU = [["Danh từ (người, vật, việc)","tion, ment, ness, er","solution, improvement, developer"],["Động từ (hành động)","Thường là từ gốc của cả họ","solve, improve, develop"],["Tính từ (tả danh từ)","ful, ive, able, al","useful, effective, technical"],["Trạng từ (tả hành động)","ly","quickly, clearly, carefully"]]

// Số bài 1 đến 15 trùng số đề.
export const NHOM = [["Gốc câu",[16,17,18]],["Danh từ",[3,19,20]],["Thì",[1,2,8,5,6,7,11,21]],["Động từ và cách tả",[4,9,22,23,12]],["Ghép câu",[10,13,14,15,24]]]

export const TEN_THEM = {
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

export const DE_DU_PHONG = [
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

export const THE = [
    {
        "so": 1,
        "ten": "To be và hiện tại đơn",
        "en": "introducing myself",
        "congThuc": "I am, you are, he is + nghề hoặc tính chất. I work, I live, I study + phần còn lại.",
        "dungKhi": "nói điều đang đúng về mình.",
        "haySai": "“I am work at a company” phải là “I work at a company”. “I am developer” phải là “I am a developer”.",
        "cau": [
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
        "so": 2,
        "ten": "He/she, phủ định, câu hỏi",
        "en": "my job and a working day",
        "congThuc": "he, she, it + động từ thêm s, vài từ thêm es như goes, riêng have đổi thành has. Phủ định là I don’t work, he doesn’t work. Câu hỏi là Do you work? Does he work?",
        "dungKhi": "nói việc lặp lại. Hay đi với always, usually, sometimes.",
        "haySai": "“My boss like it” phải là “My boss likes it”. “He doesn’t likes” phải là “He doesn’t like”, vì đã có does thì động từ không thêm s nữa.",
        "cau": [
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
        "so": 3,
        "ten": "There is, số nhiều, a và the",
        "en": "the place where I live, or my hometown",
        "congThuc": "there is + một thứ, there are + nhiều thứ. Nói về một thứ đếm được thì phải có a, an, the, my hoặc this đứng trước. Nói về nhiều thứ thì thêm s.",
        "dungKhi": "kể ở một nơi có gì. Nhắc lần đầu dùng a, nhắc lại dùng the.",
        "haySai": "“Have a market near my house” phải là “There is a market near my house”. “Many shop” phải là “many shops”.",
        "cau": [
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
        "so": 4,
        "ten": "Hai động từ đi liền nhau",
        "en": "my weekend",
        "congThuc": "want, need, plan + to + động từ. Enjoy, finish + động từ thêm ing. Like dùng được cả hai kiểu.",
        "dungKhi": "nói sở thích, dự định, việc cần làm.",
        "haySai": "“I want learn English” phải là “I want to learn English”. “I enjoy to play games” phải là “I enjoy playing games”.",
        "cau": [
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
        "so": 5,
        "ten": "Quá khứ đơn",
        "en": "the time my team won a prize at a hackathon in 2023",
        "congThuc": "động từ thêm ed như joined, worked, hoặc đổi hẳn dạng như won, made. Be đổi thành was hoặc were.",
        "dungKhi": "việc đã xong, thường có mốc như in 2023, yesterday, last week.",
        "haySai": "“In 2023 we win” phải là “In 2023 we won”. “I was joined” phải là “I joined”.",
        "them": "15 động từ đổi dạng cần nhớ trước: be was/were, have had, do did, go went, get got, make made, take took, see saw, come came, know knew, think thought, say said, find found, write wrote, win won.",
        "cau": [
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
        "so": 6,
        "ten": "Quá khứ phủ định, câu hỏi, in on at",
        "en": "a trip I remember",
        "congThuc": "I didn’t + động từ gốc. Did you + động từ gốc? In đi với tháng và năm, on đi với ngày, at đi với giờ.",
        "dungKhi": "kể chuyện không xảy ra hoặc hỏi lại chuyện đã qua.",
        "haySai": "“I didn’t went” phải là “I didn’t go”, vì did đã báo quá khứ rồi. “In Monday” phải là “on Monday”.",
        "cau": [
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
        "so": 7,
        "ten": "Đang làm thì chuyện khác xảy ra",
        "en": "a difficult bug I fixed",
        "congThuc": "was hoặc were + động từ thêm ing cho việc đang diễn ra. Việc chen vào dùng quá khứ đơn. Nối bằng when hoặc while.",
        "dungKhi": "kể lúc đang làm gì thì gặp lỗi.",
        "haySai": "“I was fix it” phải là “I was fixing it”. “While I test” phải là “While I was testing”.",
        "cau": [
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
        "so": 8,
        "ten": "Đang làm và sẽ làm",
        "en": "my progress at work and where I am stuck",
        "congThuc": "am, is, are + động từ thêm ing cho việc đang làm. Will + động từ gốc cho lời hứa hoặc việc vừa quyết. Be going to + động từ gốc cho việc đã định sẵn.",
        "dungKhi": "họp hằng ngày, nhắn tin cho trưởng nhóm.",
        "haySai": "“I doing the login page” phải là “I am doing the login page”. “I will to finish” phải là “I will finish”.",
        "cau": [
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
        "so": 9,
        "ten": "Can, should, have to, good at",
        "en": "my strengths and weaknesses",
        "congThuc": "can, should + động từ gốc. Have to + động từ gốc. Good at, bad at + động từ thêm ing.",
        "dungKhi": "nói làm được gì, nên làm gì, bắt buộc phải làm gì.",
        "haySai": "“I can to fix it” phải là “I can fix it”. “I am good at fix bugs” phải là “I am good at fixing bugs”.",
        "cau": [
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
        "so": 10,
        "ten": "Because, so, to",
        "en": "why I chose web development",
        "congThuc": "kết quả + because + lý do. Lý do + so + kết quả. To + động từ gốc để nói mục đích.",
        "dungKhi": "giải thích lý do, rất hay gặp khi phỏng vấn.",
        "haySai": "đừng dùng cả because và so trong một câu như “vì … nên” của tiếng Việt. “For get a job” phải là “to get a job”.",
        "cau": [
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
        "so": 11,
        "ten": "Hiện tại hoàn thành",
        "en": "a project I built myself",
        "congThuc": "have hoặc has + dạng thứ ba của động từ. For + khoảng thời gian, since + mốc bắt đầu.",
        "dungKhi": "việc đã làm mà không nói rõ lúc nào, hoặc việc bắt đầu từ trước và còn kéo dài. Có mốc như last month thì quay về quá khứ đơn.",
        "haySai": "“I have built it last month” phải là “I built it last month”. “I work on it for two months” phải là “I have worked on it for two months”.",
        "them": "Dạng thứ ba: thường giống dạng thêm ed. Vài từ phải nhớ: built, made, done, written, seen, sent.",
        "cau": [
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
        "so": 12,
        "ten": "So sánh",
        "en": "using AI when I code",
        "congThuc": "từ ngắn thêm er + than, từ dài dùng more + từ đó + than. Hơn tất cả thì dùng the fastest, the most useful.",
        "dungKhi": "so hai cách làm, hai công cụ, trước và sau.",
        "haySai": "“more faster” phải là “faster”. “Good than” phải là “better than”.",
        "cau": [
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
        "so": 13,
        "ten": "Who và that",
        "en": "a movie, a game or a book I like",
        "congThuc": "người + who + động từ. Vật + that + động từ. Nếu người khác làm việc đó thì vật + that + người làm + động từ, như the book that I read.",
        "dungKhi": "nói rõ người nào, vật nào trong một câu thay vì hai câu rời.",
        "haySai": "“A game it has many characters” phải là “a game that has many characters”.",
        "cau": [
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
        "so": 14,
        "ten": "Câu với if",
        "en": "explaining Vue to a beginner",
        "congThuc": "if + hiện tại đơn, vế kia cũng hiện tại đơn khi điều đó luôn đúng. If + hiện tại đơn, vế kia dùng will khi nói về kết quả sắp tới.",
        "dungKhi": "giải thích cách một thứ hoạt động.",
        "haySai": "“If the data will change” phải là “If the data changes”. Sau if không dùng will.",
        "cau": [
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
        "so": 15,
        "ten": "Câu bị động",
        "en": "how a request goes from the browser to the database",
        "congThuc": "am, is, are + dạng thứ ba của động từ. Chuyện quá khứ dùng was, were. Thêm by nếu cần nói ai làm.",
        "dungKhi": "quan tâm chuyện gì xảy ra hơn là ai làm. Tài liệu kỹ thuật dùng rất nhiều.",
        "haySai": "“The request is send” phải là “The request is sent”. “Data saved in the database” phải là “The data is saved in the database”.",
        "cau": [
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
