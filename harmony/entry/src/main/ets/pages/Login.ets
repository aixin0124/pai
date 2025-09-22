// 登录页面示例 (ArkTS 改造：使用 network 封装)
import router from '@ohos.router';
import prompt from '@ohos.prompt';
import { post } from '../common/network';
import { kvSet } from '../common/distributedKVStore';

@Component
struct LoginPage {
  @State username: string = '';
  @State password: string = '';
  @State loading: boolean = false;

  build() {
    Column({ space: 12 }) {
      Text('管理员登录').fontSize(24).fontWeight(FontWeight.Bold).margin({ top: 40 })
      TextInput({ placeholder: '账号', text: this.username })
        .onChange(v => this.username = v)
      TextInput({ placeholder: '密码', text: this.password })
        .type(InputType.Password)
        .onChange(v => this.password = v)

      Button(this.loading ? '登录中...' : '登录')
        .backgroundColor('#007DFF')
        .width('90%')
        .height(44)
        .borderRadius(8)
        .onClick(() => this.doLogin())

      Button('注册')
        .type(ButtonType.Normal)
        .onClick(() => router.pushUrl({ url: 'pages/Register' }))
    }.width('100%').padding(20).justifyContent(FlexAlign.Center)
  }

  async doLogin() {
    if (!this.username || !this.password) {
      prompt.showToast({ message: '请输入账号和密码' })
      return;
    }
    this.loading = true;
    try {
      const data = await post('/login', { username: this.username, password: this.password, role: 'ADMIN' }, { auth: false }).catch(e => { throw e; });
      // data 可能是后端返回的 Account 对象
      await kvSet('token', data?.token || 'mock-token');
      await kvSet('account', data);
      prompt.showToast({ message: '登录成功' });
      router.replaceUrl({ url: 'pages/Home' });
    } catch (e) {
      prompt.showToast({ message: (e as Error).message || '登录失败' });
    } finally {
      this.loading = false;
    }
  }
}

export default LoginPage;