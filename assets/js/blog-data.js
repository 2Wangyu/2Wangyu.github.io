export const BLOG_POSTS = [
  {
    slug: "learning-log-start",
    date: "2026-09-21",
    title: "从今天开始，记录学习的轨迹",
    category: "学习方法",
    summary: "给个人网站留下一块持续生长的空间：把每天的输入、思考和下一步行动沉淀下来。",
    tags: ["学习记录", "持续成长"],
    content: [
      {
        heading: "今天的想法",
        paragraphs: [
          "学习不只发生在完成一项任务的时刻，也发生在回看过程、整理问题和确认下一步的时候。把它写下来，才能让零散的输入慢慢变成自己的知识系统。",
        ],
      },
      {
        heading: "记录模板",
        paragraphs: [
          "每次可以从三个问题开始：今天学了什么？哪里还不理解？明天要继续推进什么？不必写得很长，重要的是保持真实和连续。",
        ],
      },
      {
        heading: "下一步",
        paragraphs: [
          "从下一次学习开始，在这个文件顶部新增一条记录。网站会自动按日期展示最新内容。",
        ],
      },
    ],
  },
];

export function findPost(posts, slug) {
  return posts.find((post) => post.slug === slug) ?? null;
}
