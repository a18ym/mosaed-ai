
import './style.css'
import { supabase } from './supabase.js'

const app = document.querySelector('#app')

app.innerHTML = `
  <main class="container" dir="rtl">

    <header>
      <h1>مساعد AI</h1>
      <p>مساعدك الذكي للدراسة والبحوث</p>
    </header>

    <section id="auth-section">
      <h2>مرحباً بك في مساعد AI</h2>
      <p>سجّل الدخول للوصول إلى محادثاتك.</p>

      <form id="auth-form">
        <input id="email" type="email"
          placeholder="البريد الإلكتروني" required>

        <input id="password" type="password"
          placeholder="كلمة المرور" minlength="6" required>

        <button type="submit" id="login-button">
          تسجيل الدخول
        </button>

        <button type="button" id="signup-button">
          إنشاء حساب جديد
        </button>
      </form>

      <p id="auth-message"></p>
    </section>

    <section id="workspace" hidden>

      <div class="chat-header">
        <span id="user-email"></span>
        <button id="logout-button" type="button">
          تسجيل الخروج
        </button>
      </div>

      <section class="services">
        <h2>ماذا تريد أن تفعل اليوم؟</h2>
        <div class="service" data-prompt="ساعدني في كتابة بحث أكاديمي عن: ">📚 كتابة البحوث</div>
        <div class="service" data-prompt="ترجم النص التالي إلى العربية: ">🌐 الترجمة</div>
        <div class="service" data-prompt="لخص النص التالي بشكل واضح: ">📝 تلخيص النصوص</div>
        <div class="service" data-prompt="اشرح لي هذا الموضوع بالتفصيل: ">🎓 شرح الدروس</div>
      </section>

      <section class="chat">

        <div class="chat-header">
          <h2>المحادثة الذكية</h2>
          <button id="new-chat" type="button">
            ＋ محادثة جديدة
          </button>
        </div>

        <h3>📂 سجل المحادثات</h3>
        <div id="history-list"></div>

        <div id="messages"></div>

        <form id="chat-form">

  <input
    id="file-input"
    type="file"
    accept=".pdf,.doc,.docx,.txt"
  >

  <input id="question"
    placeholder="اكتب سؤالك هنا..." required>

  <button id="send-button" type="submit">
    إرسال
  </button>

</form>
      </section>
    </section>
  </main>
`

const authSection = document.querySelector('#auth-section')
const workspace = document.querySelector('#workspace')
const authForm = document.querySelector('#auth-form')
const emailInput = document.querySelector('#email')
const passwordInput = document.querySelector('#password')
const loginButton = document.querySelector('#login-button')
const signupButton = document.querySelector('#signup-button')
const authMessage = document.querySelector('#auth-message')
const saveMessage = document.createElement('p')
saveMessage.id = 'save-message'
saveMessage.style.color = 'green'
document.querySelector('#workspace').prepend(saveMessage)
const logoutButton = document.querySelector('#logout-button')
const userEmail = document.querySelector('#user-email')

const input = document.querySelector('#question')
const fileInput = document.querySelector('#file-input')
const messages = document.querySelector('#messages')
const form = document.querySelector('#chat-form')
const sendButton = document.querySelector('#send-button')
const newChatButton = document.querySelector('#new-chat')
const historyList = document.querySelector('#history-list')

const STORAGE_KEY = 'mosaed_ai_conversations'
const OLD_KEY = 'mosaed_ai_chat_history'

let conversations = []
let activeId = null
let currentUser = null

function readLocalConversations() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '[]'
    )

    if (Array.isArray(saved) && saved.length) {
      return saved
    }

    const oldHistory = JSON.parse(
      localStorage.getItem(OLD_KEY) || '[]'
    )

    if (Array.isArray(oldHistory) && oldHistory.length) {
      return [{
        id: Date.now().toString(),
        title: 'محادثتي السابقة',
        messages: oldHistory,
        updatedAt: Date.now()
      }]
    }
  } catch (error) {
    console.error('Local storage error:', error)
  }

  return []
}

function saveLocal() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(conversations)
  )
}

async function saveCloud(chat) {
  if (!currentUser) {
    saveMessage.textContent = 'لا يوجد مستخدم مسجل الدخول.'
    return
  }

  const { error } = await supabase
    .from('conversations')
    .upsert({
      id: chat.id,
      user_id: currentUser.id,
      title: chat.title,
      messages: chat.messages,
      updated_at: new Date(chat.updatedAt).toISOString()
    })

  if (error) {
    saveMessage.textContent =
      'خطأ حفظ المحادثة: ' + error.message
    console.error('Cloud save error:', error)
  } else {
    saveMessage.textContent = 'تم حفظ المحادثة بنجاح.'
  }
}

async function loadCloudConversations() {
  if (!currentUser) return

  const { data, error } = await supabase
    .from('conversations')
    .select('*')
    .eq('user_id', currentUser.id)
    .order('updated_at', { ascending: false })

  if (error) {
    authMessage.textContent =
      'تعذر تحميل المحادثات: ' + error.message
    return
  }

  if (data.length > 0) {
    conversations = data.map(item => ({
      id: item.id,
      title: item.title,
      messages: item.messages || [],
      updatedAt: new Date(item.updated_at).getTime()
    }))
  } else {
    // نقل المحادثات المحلية إلى الحساب عند أول تسجيل دخول
    conversations = readLocalConversations()

    if (conversations.length > 0) {
      const rows = conversations.map(chat => ({
        id: chat.id,
        user_id: currentUser.id,
        title: chat.title,
        messages: chat.messages || [],
        updated_at: new Date(
          chat.updatedAt || Date.now()
        ).toISOString()
      }))

      const { error: uploadError } = await supabase
        .from('conversations')
        .upsert(rows)

      if (uploadError) {
        console.error('Migration error:', uploadError.message)
      }
    }
  }

  activeId = conversations[0]?.id || null
  saveLocal()
  renderAll()
}

function activeConversation() {
  return conversations.find(chat => chat.id === activeId)
}

function createConversation() {
  const chat = {
    id: Date.now().toString() +
      Math.random().toString(36).slice(2),
    title: 'محادثة جديدة',
    messages: [],
    updatedAt: Date.now()
  }

  conversations.unshift(chat)
  activeId = chat.id

  saveLocal()
  saveCloud(chat)
  renderAll()
  input.focus()
}

function renderMessages() {
  messages.replaceChildren()

  const chat = activeConversation()

  if (!chat || chat.messages.length === 0) {
    messages.textContent = 'أهلاً بك! كيف أستطيع مساعدتك؟'
    return
  }

  chat.messages.forEach(item => {
    const box = document.createElement('div')
    const paragraph = document.createElement('p')

    paragraph.textContent =
      (item.role === 'user' ? '👤 أنت: ' : '🤖 مساعد AI: ') +
      item.text

    box.appendChild(paragraph)

    if (item.role === 'assistant') {
      const copyButton = document.createElement('button')
      copyButton.type = 'button'
      copyButton.textContent = '📋 نسخ الإجابة'

      copyButton.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(item.text)
          copyButton.textContent = '✓ تم النسخ'
        } catch {
          copyButton.textContent = 'تعذر النسخ'
        }
      })

      box.appendChild(copyButton)
    }

    messages.appendChild(box)
  })
}

function renderHistory() {
  historyList.replaceChildren()

  if (conversations.length === 0) {
    historyList.textContent = 'لا توجد محادثات سابقة.'
    return
  }

  conversations.forEach(chat => {
    const row = document.createElement('div')
    row.className = 'history-item'

    const openButton = document.createElement('button')
    openButton.type = 'button'
    openButton.textContent = chat.title
    openButton.disabled = chat.id === activeId

    openButton.addEventListener('click', () => {
      activeId = chat.id
      renderAll()
    })

    const deleteButton = document.createElement('button')
    deleteButton.type = 'button'
    deleteButton.textContent = '🗑️'

    deleteButton.addEventListener('click', async () => {
      const { error } = await supabase
        .from('conversations')
        .delete()
        .eq('id', chat.id)
        .eq('user_id', currentUser.id)

      if (error) {
        alert('تعذر حذف المحادثة: ' + error.message)
        return
      }

      conversations = conversations.filter(
        item => item.id !== chat.id
      )

      if (activeId === chat.id) {
        activeId = conversations[0]?.id || null
      }

      saveLocal()
      renderAll()
    })

    row.append(openButton, deleteButton)
    historyList.appendChild(row)
  })
}

function renderAll() {
  renderHistory()
  renderMessages()
}

function showLoggedIn(user) {
  currentUser = user
  authSection.hidden = true
  workspace.hidden = false
  userEmail.textContent = user.email || ''
  authMessage.textContent = ''
}

async function signIn() {
  const email = emailInput.value.trim()
  const password = passwordInput.value

  if (!email || !password) return

  loginButton.disabled = true
  authMessage.textContent = 'جارٍ تسجيل الدخول...'

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  })

  loginButton.disabled = false

  if (error) {
    authMessage.textContent = 'تعذر تسجيل الدخول: ' + error.message
    return
  }

  showLoggedIn(data.user)
  await loadCloudConversations()
}

authForm.addEventListener('submit', async event => {
  event.preventDefault()
  await signIn()
})

signupButton.addEventListener('click', async () => {
  const email = emailInput.value.trim()
  const password = passwordInput.value

  if (!email || !password) {
    authMessage.textContent =
      'أدخل البريد الإلكتروني وكلمة المرور أولاً.'
    return
  }

  signupButton.disabled = true
  authMessage.textContent = 'جارٍ إنشاء الحساب...'

  const { data, error } = await supabase.auth.signUp({
    email,
    password
  })

  signupButton.disabled = false

  if (error) {
    authMessage.textContent =
      'تعذر إنشاء الحساب: ' + error.message
    return
  }

  if (data.session && data.user) {
    showLoggedIn(data.user)
    await loadCloudConversations()
  } else {
    authMessage.textContent =
      'تم إنشاء الحساب. افحص بريدك الإلكتروني واضغط رابط تأكيد الحساب، ثم سجّل الدخول.'
  }
})

logoutButton.addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut()

  if (error) {
    alert('تعذر تسجيل الخروج: ' + error.message)
    return
  }

  currentUser = null
  conversations = []
  activeId = null

  workspace.hidden = true
  authSection.hidden = false
  authMessage.textContent = 'تم تسجيل الخروج.'
})

newChatButton.addEventListener('click', () => {
  if (!sendButton.disabled) {
    createConversation()
  }
})

document.querySelectorAll('.service').forEach(service => {
  service.addEventListener('click', () => {
    input.value = service.dataset.prompt
    input.focus()
  })
})

form.addEventListener('submit', async event => {
  event.preventDefault()

  const question = input.value.trim()

  if (!question || sendButton.disabled || !currentUser) {
    return
  }

  if (!activeConversation()) {
    createConversation()
  }

  const chat = activeConversation()

  chat.messages.push({
    role: 'user',
    text: question
  })

  if (chat.title === 'محادثة جديدة') {
    chat.title = question.slice(0, 35)
  }

  chat.updatedAt = Date.now()

  saveLocal()
  await saveCloud(chat)
  renderAll()

  input.value = ''
  sendButton.disabled = true
  sendButton.textContent = 'جارٍ التفكير...'

  const loading = document.createElement('p')
  loading.textContent = '🤖 مساعد AI: جارٍ إعداد الإجابة...'
  messages.appendChild(loading)

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ message: question })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'حدث خطأ أثناء الطلب.')
    }

    chat.messages.push({
      role: 'assistant',
      text: data.reply || 'لم يصل رد.'
    })

  } catch (error) {
    chat.messages.push({
      role: 'assistant',
      text: '⚠️ ' + error.message
    })

  } finally {
    chat.updatedAt = Date.now()
    saveLocal()
    await saveCloud(chat)
    renderAll()

    sendButton.disabled = false
    sendButton.textContent = 'إرسال'
  }
})

// استعادة جلسة الدخول عند فتح التطبيق
async function initializeApp() {
  const { data, error } = await supabase.auth.getSession()

  if (error) {
    authMessage.textContent = error.message
    return
  }

  if (data.session?.user) {
    showLoggedIn(data.session.user)
    await loadCloudConversations()
  }
}

initializeApp()

// متابعة تغيّر حالة تسجيل الدخول
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT') {
    currentUser = null
    workspace.hidden = true
    authSection.hidden = false
  }
})
