import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowRight, BadgeCheck, Check, Eye, EyeOff, Gift, Headphones, LockKeyhole,
  Mail, ShieldCheck, Sparkles, Star, UserRound
} from 'lucide-react'
import { useShop } from '../context/ShopContext'
import { Logo } from '../components/Layout'
import { assetUrl } from '../utils'

export default function Auth() {
  const { user, login, register, notify } = useShop()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isRegister = location.pathname === '/register'
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ account: '', password: '', nickname: '', username: '', phone: '', confirm: '', agreed: true })

  useEffect(() => {
    if (user) navigate(searchParams.get('redirect') || (user.role === 'admin' ? '/admin' : '/'))
  }, [user])

  async function submit(event) {
    event.preventDefault()
    setLoading(true)
    try {
      if (isRegister) {
        if (form.password !== form.confirm) throw new Error('两次输入的密码不一致')
        if (!form.agreed) throw new Error('请先阅读并同意用户协议')
        await register({ username: form.username, password: form.password, nickname: form.nickname, phone: form.phone })
      } else {
        const loggedInUser = await login(form.account, form.password)
        navigate(searchParams.get('redirect') || (loggedInUser.role === 'admin' ? '/admin' : '/'))
        return
      }
      navigate(searchParams.get('redirect') || '/')
    } catch (error) {
      notify(error.message, 'warning')
    } finally {
      setLoading(false)
    }
  }

  function fillDemo(type) {
    if (type === 'admin') setForm({ ...form, account: 'admin', password: 'admin123' })
    else setForm({ ...form, account: 'demo', password: 'demo123' })
  }

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <section className="auth-visual">
          <div className="auth-visual-top"><Logo light /><Link to="/">返回首页 <ArrowRight size={15} /></Link></div>
          <div className="auth-visual-copy">
            <span className="section-eyebrow">WELCOME TO TUNAN CHANGGOU MALL</span>
            <h1>把喜欢的生活<br />慢慢装进日常</h1>
            <p>精选全球好物，认真对待每一次选择。<br />加入兔南畅购，解锁专属会员权益。</p>
            <div className="auth-benefits"><span><BadgeCheck /> 100% 正品保障</span><span><Gift /> 新人首单立减 20 元</span><span><Star /> 会员积分兑好礼</span></div>
          </div>
          <div className="auth-product-collage">
            <img className="collage-one" src={assetUrl('/images/products/perfume.jpg')} alt="香氛" />
            <img className="collage-two" src={assetUrl('/images/products/headphones.jpg')} alt="耳机" />
            <img className="collage-three" src={assetUrl('/images/products/watch.jpg')} alt="手表" />
            <span className="collage-badge"><Sparkles size={15} /><strong>4.9</strong><small>10,000+ 条好评</small></span>
          </div>
          <div className="auth-quote"><span>“</span><p>生活不是等待风暴过去，而是学会在雨中跳舞。</p><small>TUNAN CHANGGOU MALL · 理想生活提案</small></div>
        </section>

        <section className="auth-form-panel">
          <div className="auth-form-wrap">
            <header><span className="auth-mini-logo">T</span><h2>{isRegister ? '创建兔南畅购账号' : '欢迎回来'}</h2><p>{isRegister ? '注册即享新人专属礼遇' : '登录后继续你的理想生活探索'}</p></header>
            <div className="auth-tabs"><Link className={!isRegister ? 'active' : ''} to={`/login${location.search}`}>登录</Link><Link className={isRegister ? 'active' : ''} to={`/register${location.search}`}>注册</Link></div>
            <form className="auth-form" onSubmit={submit}>
              {isRegister ? (
                <>
                  <label><span>昵称</span><div><UserRound size={18} /><input value={form.nickname} onChange={(event) => setForm({ ...form, nickname: event.target.value })} placeholder="给自己取一个好听的昵称" required /></div></label>
                  <label><span>用户名</span><div><Mail size={18} /><input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} placeholder="3-20 位字母、数字或下划线" required /></div></label>
                  <div className="auth-form-row">
                    <label><span>密码</span><div><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="至少 6 位" required /><button type="button" onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
                    <label><span>确认密码</span><div><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} value={form.confirm} onChange={(event) => setForm({ ...form, confirm: event.target.value })} placeholder="再次输入密码" required /></div></label>
                  </div>
                  <label><span>手机号 <em>选填</em></span><div><Headphones size={17} /><input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="用于接收订单通知" /></div></label>
                  <label className="auth-agreement"><input type="checkbox" checked={form.agreed} onChange={(event) => setForm({ ...form, agreed: event.target.checked })} /><span><i><Check size={11} /></i>我已阅读并同意《用户协议》和《隐私政策》</span></label>
                </>
              ) : (
                <>
                  <label><span>账号 / 手机号</span><div><UserRound size={18} /><input value={form.account} onChange={(event) => setForm({ ...form, account: event.target.value })} placeholder="请输入用户名或手机号" required autoFocus /></div></label>
                  <label><span>登录密码</span><div><LockKeyhole size={18} /><input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="请输入登录密码" required /><button type="button" onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
                  <div className="auth-options"><label><input type="checkbox" defaultChecked /> 记住我</label><button type="button">忘记密码？</button></div>
                </>
              )}
              <button type="submit" className="button button-primary auth-submit" disabled={loading}>{loading ? '请稍候...' : isRegister ? '注册并登录' : '登录兔南畅购'} <ArrowRight size={18} /></button>
            </form>

            {!isRegister && (
              <div className="demo-accounts">
                <span>演示账号 · 一键填入</span>
                <div><button type="button" onClick={() => fillDemo('user')}><UserRound size={15} /><strong>普通用户</strong><small>demo / demo123</small></button><button type="button" onClick={() => fillDemo('admin')}><ShieldCheck size={15} /><strong>管理员</strong><small>admin / admin123</small></button></div>
              </div>
            )}

            <div className="auth-switch">{isRegister ? '已有兔南畅购账号？' : '还没有账号？'} <Link to={isRegister ? `/login${location.search}` : `/register${location.search}`}>{isRegister ? '立即登录' : '免费注册'}</Link></div>
          </div>
          <footer className="auth-footer"><span><ShieldCheck size={13} /> 安全加密</span><span>© 2026 兔南畅购商城</span><span>客服 400-820-8820</span></footer>
        </section>
      </div>
    </div>
  )
}

