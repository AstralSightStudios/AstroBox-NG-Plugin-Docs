import { defineI18nUI } from "fumadocs-ui/i18n";
import { i18n } from "./i18n";

export const i18nUI = defineI18nUI(i18n, {
  translations: {
    "zh-CN": {
      displayName: "简体中文",
      search: "搜索",
      searchNoResult: "未找到相关结果",
      toc: "大纲",
      tocNoHeadings: "暂无目录",
      lastUpdate: "最后更新于",
      chooseLanguage: "选择语言",
      nextPage: "下一页",
      previousPage: "上一页",
      chooseTheme: "切换主题",
      editOnGithub: "在 GitHub 上编辑",
    },
    en: {
      displayName: "English",
      search: "Search",
      searchNoResult: "No results found",
      toc: "On this page",
      tocNoHeadings: "No Headings",
      lastUpdate: "Last updated on",
      chooseLanguage: "Choose a language",
      nextPage: "Next Page",
      previousPage: "Previous Page",
      chooseTheme: "Theme",
      editOnGithub: "Edit on GitHub",
    },
  },
});
