// hvigor 构建入口文件
// 参赛原型最小版本；导入 @ohos/hvigor (DevEco Studio 自动管理)
// 可在后续开启产品构建差异化、代码检查、混淆等任务

import { appTasks } from '@ohos/hvigor-ohos-plugin';

export default {
  system: appTasks, // 默认包含 assemble/package 等任务
};
