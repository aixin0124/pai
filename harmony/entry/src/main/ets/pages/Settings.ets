// 设置页面：切换 mockMode / 清除历史 / 显示版本
import prompt from '@ohos.prompt';
import { FEATURE_FLAGS } from '../common/config';
import { clearHistory } from '../common/history';
import router from '@ohos.router';

@Component
struct SettingsPage {
  @State mockMode: boolean = FEATURE_FLAGS.mockMode;
  @State offlineOnly: boolean = false; // 占位：未来可控制仅本地 AI 推理

  build() {
    Column({ space: 18 }) {
      Text('设置').fontSize(24).fontWeight(FontWeight.Bold).margin({ top: 32 })

      Row() {
        Text('Mock 传感器模式').width('60%')
        Toggle({ checked: this.mockMode }).onChange(v => this.toggleMock(v))
      }.width('100%')

      Row() {
        Text('离线 AI 兜底优先').width('60%')
        Toggle({ checked: this.offlineOnly }).onChange(v => this.offlineOnly = v)
      }.width('100%')

      Button('清空推荐历史').onClick(()=> this.doClearHistory())
        .backgroundColor('#C62828').height(40).width('100%').borderRadius(6)

      Button('返回首页').onClick(()=> router.replaceUrl({ url: 'pages/Home' }))
        .height(40).width('100%').borderRadius(6)

      Text('版本: 1.0.0 (脚手架)').fontSize(12).fontColor('#888').margin({ top: 40 })
      Text('说明: 本页面切换仅影响运行时内存标志。').fontSize(12).fontColor('#888')
    }.width('100%').padding(20)
  }

  toggleMock(v: boolean) {
    this.mockMode = v;
    FEATURE_FLAGS.mockMode = v; // 动态修改运行期 flag
    prompt.showToast({ message: '已切换: ' + (v ? 'Mock' : 'Real') });
  }

  async doClearHistory() {
    await clearHistory();
    prompt.showToast({ message: '历史已清空' });
  }
}

export default SettingsPage;