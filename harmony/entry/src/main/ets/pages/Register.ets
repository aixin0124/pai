// 注册页面示例 (ArkTS 草案)
import router from '@ohos.router';
import prompt from '@ohos.prompt';

@Component
struct RegisterPage {
  @State username: string = '';
  @State password: string = '';

  build() {
    Column({ space: 12 }) {
      Text('注册').fontSize(24).fontWeight(FontWeight.Bold).margin({ top: 40 })
      TextInput({ placeholder: '账号', text: this.username })
        .onChange(v => this.username = v)
      TextInput({ placeholder: '密码', text: this.password })
        .type(InputType.Password)
        .onChange(v => this.password = v)
      Button('提交注册')
        .onClick(() => this.doRegister())
    }.width('100%').padding(20)
  }

  async doRegister() {
    if (!this.username || !this.password) { prompt.showToast({ message: '请输入账号密码' }); return; }
    // 由于后端 /register 目前只是返回 success，可在此直接跳转
    prompt.showToast({ message: '注册成功(示例)' });
    router.replaceUrl({ url: 'pages/Login' });
  }
}

export default RegisterPage;