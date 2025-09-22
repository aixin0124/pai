import Ability from '@ohos.app.ability.UIAbility';
import window from '@ohos.window';
import router from '@ohos.router';
import { initDistributedKV } from '../common/distributedKVStore';
import prompt from '@ohos.prompt';

export default class EntryAbility extends Ability {
  onCreate(want, launchParam) {
    console.info('EntryAbility onCreate');
  }

  onDestroy() {
    console.info('EntryAbility onDestroy');
  }

  onWindowStageCreate(windowStage: window.WindowStage) {
    // 加载首页路由
    windowStage.loadContent('pages/Login', (err) => {
      if (err.code) {
        console.error('加载页面失败', JSON.stringify(err));
      }
    });
    // 初始化分布式 KV (若失败自动降级内存)
    this.initKV();
  }

  onWindowStageDestroy() {
    console.info('窗口销毁');
  }

  onForeground() {
    console.info('EntryAbility onForeground');
  }

  onBackground() {
    console.info('EntryAbility onBackground');
  }

  private async initKV() {
    try {
      await initDistributedKV();
      console.info('Distributed KV init success');
    } catch (e) {
      console.warn('Distributed KV init failed, fallback memory', JSON.stringify(e));
      prompt.showToast({ message: '分布式不可用，已降级本地' });
    }
  }
}
