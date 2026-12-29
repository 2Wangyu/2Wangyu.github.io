export const BLOG_POSTS = [
  {
    slug: "hand-sim2real", date: "2026-12-16",
    title: "从 URDF 到真机：同样是 30°，灵巧手的拇指为什么弯得不一样？",
    category: "机器人", theme: "灵巧手 · Sim2Real",
    cover: "assets/p2/follow.jpg",
    summary: "把拇指屈曲固定在 30°，只改侧摆，两个指节的角度都变了。再看 14 秒 P2 左手跟随实拍和捏合回放，弄清指尖间距、RGB 标定和 URDF 迁移。",
    url: "hand-sim2real.html",
    tags: ["URDF", "Sim2Real", "灵巧手", "MuJoCo", "P2"],
    content: [{heading:"灵巧手仿真与真机映射", paragraphs:["Real2Sim、PCHIP 插值、欠驱动关节联动、PPF 点云配准与指令反算。"]}],
  },
  {
    slug: "libero",
    date: "2026-12-13",
    title: "用 GPT 操作仿真机械臂，130 个任务能完成多少？",
    category: "具身智能",
    theme: "LIBERO · 实验复盘",
    cover: "assets/images/arm-study.svg",
    summary: "从首轮通过 106 个任务，到复盘 24 个失败案例，再看给 GPT 加上抓放技能后，机械臂能否独立把东西放稳。",
    url: "libero.html",
    tags: ["LIBERO", "GPT", "机器人"],
    content: [{ heading: "四轮实验", paragraphs: ["Sol、Astra、5090 对照，黑碗、推盘子、汤罐与 pick / place 技能复测。"] }],
  },
  {
    slug: "soda-real", date: "2026-12-03",
    title: "双臂开汽水，瓶盖掉了就算成功吗？",
    category: "机器人", theme: "真机实拍 · 六篇研发手记",
    cover: "assets/soda/39.jpg",
    summary: "实拍里，第 53 秒瓶盖掉了。翻了 214 条调试记录，我才看清从抓瓶到交接，哪些问题要到下一步才暴露。",
    url: "soda-real.html",
    tags: ["双臂", "灵巧手", "开汽水", "真机"],
    content: [{heading:"真机开瓶",paragraphs:["Soda 双臂灵巧手长程任务，抓瓶、深度定位、挂钩撬盖、退出工具、规划耗时、视觉验盖和交接。"]}],
  },
  {
    slug: "soda-pi05", date: "2026-11-05",
    title: "让双臂机器人开汽水，π0.5 学到了哪一步？",
    category: "具身智能", theme: "π0.5 · 双臂操作",
    cover: "assets/soda/pry.png",
    summary: "从 500 条双臂操作示范里截出抓瓶这一步。同样是 20 个验证场景，按五指抓稳算通过了 15 个，加上掌部接触只剩 8 个。差在哪？",
    url: "soda-pi05.html",
    tags: ["π0.5", "VLA", "Isaac Sim", "灵巧手"],
    content: [{heading:"双臂抓瓶实验", paragraphs:["bimanual-soda-pi05，OpenPI 全参数微调，Joint42 与 TCP40，PhysX 抓瓶评分。"]}],
  },
  {
    slug: "jaka", date: "2026-10-08",
    title: "看见了，为什么还抓不准？河北师范大学机械臂教学项目",
    category: "机器人", theme: "真机教学 · 现场实拍",
    cover: "assets/jaka/lab.jpg",
    summary: "给 JAKA A5 装上公司自研的 P 手，从桌上拿起一个苹果。五篇开发笔记，记录相机标定、手指求解和连续搬运。",
    url: "jaka.html",
    tags: ["JAKA", "灵巧手", "机器人", "手眼标定"],
    content: [{heading:"河北师范大学教学项目",paragraphs:["Gemini 2、YOLOE、P 手与小智指令。"]}],
  },
  {
    slug: "juejin-codex-claude-open-source",
    date: "2026-09-22",
    title: "Codex / Claude 使用笔记（1）：AI 编程也要讲开源节流",
    category: "AI 编程",
    theme: "掘金 · 外部文章",
    cover: "assets/images/code-study.svg",
    summary: "我如何管理 Codex 和 Claude 的 Token 消耗，配置 Serena、整理会话归档，并在不同服务之间切换。",
    url: "https://juejin.cn/post/7687865854437474354",
    tags: ["Codex", "Claude", "AI 编程", "效率"],
    content: [
      {
        heading: "在掘金阅读完整文章",
        paragraphs: [
          "这是一篇外部文章索引。点击卡片即可打开掘金原文，查看完整内容。",
        ],
      },
    ],
  },
];

export const isArticlePage = url => BLOG_POSTS.some(post => post.url === url && url?.endsWith(".html"));

export function findPost(posts, slug) {
  return posts.find((post) => post.slug === slug) ?? null;
}
