
import './style.css'

const app = document.querySelector('#app')

app.innerHTML = `
  <main class="container" dir="rtl">
    <header>
      <h1>مساعد AI</h1>
      <p>مساعدك الذكي للدراسة والبحوث</p>
    </header>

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
        <button id="new-chat" type="button">＋ محادثة جديدة</button>
      </div>

      <h3>📂 سجل المحادثات</h3>
      <div id="history-list"></div>

      <div id="messages"></div>

      <form id="chat-form">
        <input id="question" placeholder="اكتب سؤالك هنا..." required>
        <button id="send-button" type="submit">إرسال</button>
      </form>
    </section>
  </main>
`

const input = document.querySelector('#question')
const messages = document.querySelector('#messages')
const form = document.querySelector('#chat-form')
const sendButton = document.querySelector('#send-button')
const newChatButton = document.querySelector('#new-chat')
const historyList = document.querySelector('#history-list')

const STORAGE_KEY = 'mosaed_ai_conversations'
const OLD_KEY = 'mosaed_ai_chat_history'

let conversations = []

try {
  conversations = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  if (!Array.isArray(conversations)) conversations = []
} catch {
  conversations = []
}

// نقل المحادثات القديمة إن وجدت
if (conversations.length === 0) {
  try {
    const oldHistory = JSON.parse(localStorage.getItem(OLD_KEY) || '[]')

    if (Array.isArray(oldHistory) && oldHistory.length) {
      conversations.push({
        id: Date.now().toString(),
        title: 'محادثتي السابقة',
        messages: oldHistory,
        updatedAt: Date.now()
      })
    }
  } catch {
    // لا توجد محادثات قديمة قابلة للنقل
  }
}

let activeId = conversations[0]?.id || null

function saveAll() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations))
}

function activeConversation() {
  return conversations.find(chat => chat.id === activeId)
}

function createConversation() {
  const chat = {
    id: Date.now().toString() + Math.random().toString(36).slice(2),
    title: 'محادثة جديدة',
    messages: [],
    updatedAt: Date.now()
  }

  conversations.unshift(chat)
  activeId = chat.id
  saveAll()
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
      (item.role === 'user' ? '👤 أنت: ' : '🤖 مساعد AI: ') + item.text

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

    deleteButton.addEventListener('click', () => {
      conversations = conversations.filter(item => item.id !== chat.id)

      if (activeId === chat.id) {
        activeId = conversations[0]?.id || null
      }

      saveAll()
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

saveAll()
renderAll()

newChatButton.addEventListener('click', () => {
  if (sendButton.disabled) return
  createConversation()
})

document.querySelectorAll('.service').forEach(service => {
  service.addEventListener('click', () => {
    input.value = service.dataset.prompt
    input.focus()
  })
})

form.addEventListener('submit', async e => {
  e.preventDefault()

  const question = input.value.trim()
  if (!question || sendButton.disabled) return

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
  saveAll()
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
    saveAll()
    renderAll()
    sendButton.disabled = false
    sendButton.textContent = 'إرسال'
  }
})
