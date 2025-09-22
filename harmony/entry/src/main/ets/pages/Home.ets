// Home 页面示例 (ArkTS 草案)
import router from '@ohos.router';

@Component
struct HomePage {
  build() {
    Column({ space: 16 }) {
      Text('主页').fontSize(24).fontWeight(FontWeight.Bold).margin({ top: 32 })
      Button('健康监测')
        .onClick(() => router.pushUrl({ url: 'pages/Health' }))
      Button('管理员管理')
        .onClick(() => router.pushUrl({ url: 'pages/Admin' }))
      Button('推荐历史')
        .onClick(() => router.pushUrl({ url: 'pages/History' }))
      Button('设置')
        .onClick(() => router.pushUrl({ url: 'pages/Settings' }))
    }.width('100%').padding(20)
  }
}

export default HomePage;