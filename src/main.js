
import './style.css'
import { supabase } from './supabase.js'
import * as pdfjsLib from 'pdfjs-dist'
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import mammoth from 'mammoth/mammoth.browser'
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  Footer,
  PageNumber,
  SectionType
} from 'docx'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker

const app = document.querySelector('#app')

app.innerHTML = `
<main class="container" dir="rtl">
  <header>
    <h1>مساعد AI</h1>
    <p>مساعدك الذكي للدراسة والبحوث</p>
  </header>

  <section id="auth-section">
    <h2>تسجيل الدخول</h2>
    <form id="auth-form">
      <input id="email" type="email" placeholder="البريد الإلكتروني" required>
      <input id="password" type="password" placeholder="كلمة المرور" minlength="6" required>
      <button type="submit">تسجيل الدخول</button>
      <button type="button" id="signup-button">إنشاء حساب جديد</button>
    </form>
    <p id="auth-message"></p>
  </section>

  <section id="workspace" hidden>
    <div class="chat-header">
      <span id="user-email"></span>
      <button id="logout-button" type="button">تسجيل الخروج</button>
    </div>

    <section class="services">
      <h2>الخدمات الأكاديمية</h2>
      <div class="service" data-prompt="ساعدني في كتابة بحث أكاديمي عن: ">📚 كتابة البحوث</div>
      <div class="service" data-prompt="ترجم النص التالي إلى العربية: ">🌐 الترجمة</div>
      <div class="service" data-prompt="لخص النص التالي بشكل علمي: ">📝 تلخيص النصوص</div>
      <div class="service" data-prompt="اشرح لي هذا الموضوع بالتفصيل: ">🎓 شرح الدروس</div>
    </section>

    <section class="research-builder">
      <h2>إنشاء بحث أو تقرير أكاديمي</h2>

      <label for="research-type">نوع العمل</label>
      <select id="research-type">
        <option value="بحث">بحث</option>
        <option value="تقرير">تقرير</option>
      </select>

      <label for="research-title">اسم البحث أو التقرير</label>
      <input id="research-title" placeholder="اكتب عنوان البحث">

      <label for="university-name">اسم الجامعة</label>
      <input id="university-name" value="جامعة الموصل">

      <label for="college-name">اسم الكلية</label>
      <input id="college-name" value="كلية الآداب">

      <label for="department-name">اسم القسم</label>
      <input id="department-name" value="قسم معلومات وتقنيات المعرفة">

      <label for="student-name">اسم الطالب</label>
      <input id="student-name" placeholder="اسم الطالب">

      <label for="supervisor-name">اسم المشرف</label>
      <input id="supervisor-name" placeholder="اسم المشرف">

      <label for="academic-year">السنة الدراسية</label>
      <input id="academic-year" placeholder="مثال: 2026 - 2027">

      <label for="research-pages">عدد الصفحات المطلوب</label>
      <input id="research-pages" type="number" min="3" max="50" value="10">

      <label for="research-level">المستوى الدراسي</label>
      <select id="research-level">
        <option value="بحث جامعي">بحث جامعي</option>
        <option value="بحث دبلوم">بحث دبلوم</option>
        <option value="بحث بكالوريوس">بحث بكالوريوس</option>
        <option value="بحث دراسات عليا">بحث دراسات عليا</option>
      </select>

      <button id="generate-research" type="button">إنشاء البحث أو التقرير</button>
      <p id="research-message"></p>
    </section>
<section class="research-archive">
  <h2>📚 بحوثي وتقاريري</h2>
  <p>أرشيف البحوث والتقارير المحفوظة في حسابك.</p>
  <div id="research-archive-list"></div>
</section>
    <section class="chat">
      <div class="chat-header">
        <h2>المحادثة</h2>
        <button id="new-chat" type="button">＋ محادثة جديدة</button>
      </div>

      <h3>سجل المحادثات</h3>
      <div id="history-list"></div>

      <div id="messages"></div>

      <form id="chat-form">
        <input id="file-input" type="file" accept=".pdf,.docx,.txt">
        <p id="file-message"></p>
        <input id="question" placeholder="اكتب سؤالك أو اطلب استكمال البحث">
        <button id="send-button" type="submit">إرسال</button>
      </form>

      <p id="save-message"></p>
    </section>
    </section>

  <footer class="site-footer">
   <nav aria-label="روابط الموقع">
  <a href="/privacy.html">سياسة الخصوصية</a>
  <a href="/terms.html">شروط الاستخدام</a>
  <a href="/about.html">من نحن</a>
  <a href="/contact.html">اتصل بنا</a>
  <a href="/delete-account.html">حذف الحساب والبيانات</a>
</nav> 
    <p>© 2027 مساعد AI - جميع الحقوق محفوظة</p>
  </footer>
</main>
`

// عناصر الصفحة
const $ = selector => document.querySelector(selector)

const authSection = $('#auth-section')
const workspace = $('#workspace')
const authForm = $('#auth-form')
const emailInput = $('#email')
const passwordInput = $('#password')
const signupButton = $('#signup-button')
const authMessage = $('#auth-message')
const logoutButton = $('#logout-button')
const userEmail = $('#user-email')

const input = $('#question')
const fileInput = $('#file-input')
const fileMessage = $('#file-message')
const messagesElement = $('#messages')
const form = $('#chat-form')
const sendButton = $('#send-button')
const newChatButton = $('#new-chat')
const historyList = $('#history-list')
const researchArchiveList = $('#research-archive-list')
const saveMessage = $('#save-message')

const researchType = $('#research-type')
const researchTitle = $('#research-title')
const universityName = $('#university-name')
const collegeName = $('#college-name')
const departmentName = $('#department-name')
const studentName = $('#student-name')
const supervisorName = $('#supervisor-name')
const academicYear = $('#academic-year')
const researchPages = $('#research-pages')
const researchLevel = $('#research-level')
const generateResearchButton = $('#generate-research')
const researchMessage = $('#research-message')

const STORAGE_KEY = 'mosaed_ai_conversations'
const MAX_FILE_SIZE = 10 * 1024 * 1024
const MAX_FILE_TEXT = 20000
const MAX_CONTEXT_MESSAGES = 20

let conversations = []
let activeId = null
let currentUser = null
let selectedFileText = ''
let selectedFileName = ''
let sending = false

// أدوات عامة
function escapeHTML(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function getActiveChat() {
  return conversations.find(chat => chat.id === activeId)
}

function getChatCover(chat) {
  if (!chat) return null
  if (chat.cover) return chat.cover

  const message = chat.messages.find(item => item.cover)
  return message?.cover || null
}

function getStorageKey() {
  if (currentUser) {
    return `${STORAGE_KEY}_${currentUser.id}`
  }

  return `${STORAGE_KEY}_guest`
}

function readLocalConversations() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(getStorageKey()) || '[]'
    )

    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

function saveLocal() {
  localStorage.setItem(
    getStorageKey(),
    JSON.stringify(conversations)
  )
}

function makeId() {
  return Date.now().toString() + Math.random().toString(36).slice(2)
}

// حفظ المحادثة على Supabase
async function saveCloud(chat) {
  if (!currentUser || !chat) return

  const { error } = await supabase
    .from('conversations')
    .upsert({
      id: chat.id,
      user_id: currentUser.id,
      title: chat.title,
      messages: chat.messages,
      updated_at: new Date(chat.updatedAt || Date.now()).toISOString()
    })

  if (error) {
    console.error('Cloud save error:', error)
    saveMessage.textContent = 'تعذر حفظ المحادثة على الحساب.'
  } else {
    saveMessage.textContent = 'تم حفظ المحادثة.'
  }
}

// تحميل المحادثات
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

  conversations = (data || []).map(item => ({
    id: item.id,
    title: item.title,
    messages: item.messages || [],
    updatedAt: new Date(item.updated_at).getTime()
  }))

  activeId = conversations[0]?.id || null

  saveLocal()
  renderAll()
}

// إنشاء محادثة جديدة
function createConversation() {
  const chat = {
    id: makeId(),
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

// استخراج النص من الملفات
async function extractTextFromFile(file) {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('حجم الملف أكبر من 10 ميغابايت.')
  }

  const extension = file.name.split('.').pop().toLowerCase()
  let text = ''

  if (extension === 'txt') {
    text = await file.text()
  } else if (extension === 'docx') {
    const arrayBuffer = await file.arrayBuffer()
    const result = await mammoth.extractRawText({ arrayBuffer })
    text = result.value
  } else if (extension === 'pdf') {
    const arrayBuffer = await file.arrayBuffer()

    const pdf = await pdfjsLib.getDocument({
      data: arrayBuffer
    }).promise

    const pages = []

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber)
      const content = await page.getTextContent()
      pages.push(content.items.map(item => item.str || '').join(' '))
    }

    text = pages.join('\n\n')
    await pdf.destroy()
  } else {
    throw new Error('نوع الملف غير مدعوم. استخدم PDF أو DOCX أو TXT.')
  }

  text = text.trim()

  if (!text) {
    throw new Error('لم يتم العثور على نص قابل للاستخراج في الملف.')
  }

  const wasLimited = text.length > MAX_FILE_TEXT

  return {
    text: text.slice(0, MAX_FILE_TEXT),
    wasLimited
  }
}

// تنسيق نصوص المحادثة
function formatMessage(text) {
  return escapeHTML(text)
    .replace(/^### (.*)$/gm, '<h4>$1</h4>')
    .replace(/^## (.*)$/gm, '<h3>$1</h3>')
    .replace(/^# (.*)$/gm, '<h2>$1</h2>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>')
}

// البحث عن غلاف المحادثة
function getMessageCover(chat, message) {
  return message.cover || getChatCover(chat)
}

// عرض المحادثات
function renderMessages() {
  const chat = getActiveChat()
  messagesElement.innerHTML = ''

  if (!chat) return

  chat.messages.forEach((item, index) => {
    const wrapper = document.createElement('div')
    wrapper.className = item.role === 'user' ? 'user-message' : 'assistant-message'

    const content = document.createElement('div')
    content.innerHTML = formatMessage(item.text || '')
    wrapper.appendChild(content)

    if (item.role === 'assistant') {
      const actions = document.createElement('div')
      actions.className = 'message-actions'

      const copyButton = document.createElement('button')
      copyButton.type = 'button'
      copyButton.textContent = 'نسخ الإجابة'
      copyButton.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(item.text || '')
          copyButton.textContent = 'تم النسخ'
          setTimeout(() => copyButton.textContent = 'نسخ الإجابة', 1500)
        } catch {
          alert('تعذر النسخ من المتصفح.')
        }
      })

      const wordButton = document.createElement('button')
      wordButton.type = 'button'
      wordButton.textContent = 'تحميل Word'
      wordButton.addEventListener('click', () => {
        downloadWord(item.text || '', index, getMessageCover(chat, item))
      })

      const pdfButton = document.createElement('button')
      pdfButton.type = 'button'
      pdfButton.textContent = 'تحميل PDF'
      pdfButton.addEventListener('click', () => {
        downloadPDF(item.text || '', index, getMessageCover(chat, item))
      })

      actions.append(copyButton, wordButton, pdfButton)
      wrapper.appendChild(actions)
    }

    messagesElement.appendChild(wrapper)
  })

  messagesElement.scrollTop = messagesElement.scrollHeight
}

// عرض سجل المحادثات
function renderHistory() {
  historyList.innerHTML = ''

  conversations.forEach(chat => {
    const row = document.createElement('div')
    row.className = 'history-item'

    const openButton = document.createElement('button')
    openButton.type = 'button'
    openButton.textContent = chat.title || 'محادثة جديدة'
    openButton.addEventListener('click', () => {
      activeId = chat.id
      renderAll()
    })

    const deleteButton = document.createElement('button')
    deleteButton.type = 'button'
    deleteButton.textContent = 'حذف'
    deleteButton.addEventListener('click', async () => {
      if (!confirm('هل تريد حذف هذه المحادثة؟')) return

      conversations = conversations.filter(item => item.id !== chat.id)

      if (currentUser) {
        const { error } = await supabase
          .from('conversations')
          .delete()
          .eq('id', chat.id)
          .eq('user_id', currentUser.id)

        if (error) console.error(error)
      }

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
// عرض أرشيف البحوث والتقارير

function renderResearchArchive() {
  researchArchiveList.innerHTML = ''

  const researchChats = conversations.filter(
    chat => getChatCover(chat)
  )

  if (researchChats.length === 0) {
    researchArchiveList.textContent =
      'لا توجد بحوث أو تقارير محفوظة حالياً.'
    return
  }

  researchChats.forEach(chat => {
    const item = document.createElement('div')
    item.className = 'history-item'

    const openButton = document.createElement('button')
    openButton.type = 'button'
    openButton.textContent =
      getChatCover(chat)?.title || chat.title || 'بحث بدون عنوان'

    openButton.addEventListener('click', () => {
      activeId = chat.id
      renderAll()
    })

    const editButton = document.createElement('button')
    editButton.type = 'button'
    editButton.textContent = 'تعديل العنوان'

    editButton.addEventListener('click', async () => {
      const cover = getChatCover(chat)

      const newTitle = prompt(
        'اكتب العنوان الجديد للبحث:',
        cover?.title || chat.title || ''
      )

      if (newTitle === null) return

      const cleanTitle = newTitle.trim()

      if (!cleanTitle) {
        alert('يرجى كتابة عنوان صحيح.')
        return
      }

      if (chat.cover) {
        chat.cover = { ...chat.cover, title: cleanTitle }
      }

      chat.messages.forEach(message => {
        if (message.cover) {
          message.cover = {
            ...message.cover,
            title: cleanTitle
          }
        }
      })

      chat.title = cleanTitle
      chat.updatedAt = Date.now()

      saveLocal()

      if (currentUser) {
        const { error } = await supabase
          .from('conversations')
          .update({
            title: chat.title,
            messages: chat.messages,
            updated_at: new Date(chat.updatedAt).toISOString()
          })
          .eq('id', chat.id)
          .eq('user_id', currentUser.id)

        if (error) {
          alert('تعذر حفظ العنوان: ' + error.message)
          return
        }
      }

      renderAll()
      alert('تم تعديل عنوان البحث بنجاح.')
    })

    const deleteButton = document.createElement('button')
    deleteButton.type = 'button'
    deleteButton.textContent = 'حذف البحث'

    deleteButton.addEventListener('click', async () => {
      if (!confirm('هل تريد حذف هذا البحث نهائياً؟')) return

      if (currentUser) {
        const { error } = await supabase
          .from('conversations')
          .delete()
          .eq('id', chat.id)
          .eq('user_id', currentUser.id)

        if (error) {
          alert('تعذر حذف البحث: ' + error.message)
          return
        }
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

    item.append(openButton, editButton, deleteButton)
    researchArchiveList.appendChild(item)
  })
}

function renderAll() {
  renderHistory()
  renderMessages()
  renderResearchArchive()
}

// إنشاء عنوان المحادثة من أول سؤال
function updateChatTitle(chat, text) {
  if (!chat || chat.title !== 'محادثة جديدة') return

  const clean = text
    .replace(/\s+/g, ' ')
    .replace(/^إنشاء بحث أكاديمي[\s\S]*/i, 'بحث أكاديمي جديد')

  chat.title = clean.slice(0, 55) || 'محادثة جديدة'
}

// تجهيز سياق المحادثة لإرساله إلى API
function getApiMessages(chat) {
  return chat.messages
    .filter(item =>
      (item.role === 'user' || item.role === 'assistant') &&
      typeof item.text === 'string' &&
      item.text.trim()
    )
    .slice(-MAX_CONTEXT_MESSAGES)
    .map(item => ({
      role: item.role,
      content: item.text.slice(0, 12000)
    }))
}

// إرسال الرسالة إلى الذكاء الاصطناعي
async function sendToAI(chat) {
  const apiMessages = getApiMessages(chat)

  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      messages: apiMessages
    })
  })

  const data = await response.json()

  if (!response.ok || data.error) {
    throw new Error(data.error || 'حدث خطأ أثناء الاتصال بالمساعد.')
  }

  if (!data.reply || typeof data.reply !== 'string') {
    throw new Error('لم تصل إجابة صالحة من الخدمة.')
  }

  return data.reply
}

// إرسال سؤال أو طلب استكمال
async function submitMessage(message, cover = null) {
  if (sending) return

  const chat = getActiveChat()

  if (!chat) {
    createConversation()
    return submitMessage(message, cover)
  }

  const cleanMessage = String(message || '').trim()

  if (!cleanMessage) return

  sending = true
  sendButton.disabled = true
  generateResearchButton.disabled = true
  sendButton.textContent = 'جارٍ الإرسال...'

  const userItem = {
    role: 'user',
    text: cleanMessage,
    createdAt: Date.now()
  }

  if (cover) {
    chat.cover = cover
    userItem.cover = cover
  }

  chat.messages.push(userItem)

  updateChatTitle(chat, cleanMessage)
  chat.updatedAt = Date.now()

  saveLocal()
  renderAll()
  await saveCloud(chat)

  try {
    const answer = await sendToAI(chat)

    const assistantItem = {
      role: 'assistant',
      text: answer,
      createdAt: Date.now()
    }

    if (cover) {
      assistantItem.cover = cover
    }

    chat.messages.push(assistantItem)
    chat.updatedAt = Date.now()

    saveLocal()
    renderAll()
    await saveCloud(chat)
  } catch (error) {
    const errorItem = {
      role: 'assistant',
      text: 'تعذر إكمال الطلب: ' + error.message,
      createdAt: Date.now()
    }

    chat.messages.push(errorItem)
    chat.updatedAt = Date.now()

    saveLocal()
    renderAll()
  } finally {
    sending = false
    sendButton.disabled = false
    generateResearchButton.disabled = false
    sendButton.textContent = 'إرسال'
    input.focus()
  }
}

// بناء طلب البحث الأكاديمي
function generateResearchPrompt(data) {
  return `
اكتب ${data.type} أكاديمياً متكاملاً باللغة العربية الفصحى حول الموضوع التالي:

عنوان ${data.type}: ${data.title}

المستوى الدراسي: ${data.level}
الحجم المستهدف: ${data.pages} صفحة تقريباً.

تعليمات إعداد المحتوى:

1. ابدأ مباشرة بالمحتوى الأكاديمي، دون مقدمة محادثية مثل "إليك البحث" أو "بالتأكيد".
2. لا تكتب غلافاً؛ الغلاف ينشأ بصورة مستقلة.
3. لا تذكر اسم أي مساعد أو برنامج أو منصة.
4. لا تضف عبارات دعائية أو ختامية خارج الموضوع.
5. استخدم عنواناً رئيسياً واضحاً ثم مقدمة وعناصر منظمة وفصولاً أو مباحث مناسبة لطبيعة الموضوع.
6. اشرح الأفكار شرحاً علمياً وافياً، ولا تكتفِ بتعريفات قصيرة.
7. حافظ على ترابط الفقرات والتسلسل المنطقي.
8. أضف خاتمة تتضمن أبرز النتائج والاستنتاجات.
9. لا تضف قائمة مصادر ومراجع إلا إذا طلب الطالب ذلك صراحة.
10. لا تخترع مصادر أو أسماء مؤلفين أو كتب أو تواريخ أو روابط.
11. إذا تعذر إنجاز الحجم المطلوب في إجابة واحدة، اكتب الجزء الأول بصورة مكتملة ومنظمة، ثم اذكر آخر عنوان وصلت إليه فقط، حتى يمكن استكماله في الرسائل التالية.
12. اجعل الترقيم يبدأ من الرقم 1.
13. لا تكرر الفقرات ولا تملأ الصفحات بكلام مكرر.

المطلوب محتوى البحث أو التقرير فقط.
`
}

// إنشاء غلاف البحث
function getCoverData() {
  return {
    university: universityName.value.trim(),
    college: collegeName.value.trim(),
    department: departmentName.value.trim(),
    title: researchTitle.value.trim(),
    student: studentName.value.trim(),
    supervisor: supervisorName.value.trim(),
    year: academicYear.value.trim()
  }
}

// زر إنشاء البحث
generateResearchButton.addEventListener('click', async () => {
  if (sending) return

  const title = researchTitle.value.trim()

  if (!title) {
    researchMessage.textContent = 'يرجى كتابة عنوان البحث أو التقرير.'
    return
  }

  const pages = Number(researchPages.value)

  if (!Number.isInteger(pages) || pages < 3 || pages > 50) {
    researchMessage.textContent = 'عدد الصفحات يجب أن يكون بين 3 و50.'
    return
  }

  const cover = getCoverData()

  if (!cover.university || !cover.college || !cover.department ||
      !cover.student || !cover.supervisor || !cover.year) {
    researchMessage.textContent = 'يرجى إكمال بيانات الغلاف.'
    return
  }

  const data = {
    type: researchType.value,
    title,
    pages,
    level: researchLevel.value
  }

  const prompt = generateResearchPrompt(data)

  if (!getActiveChat()) {
    createConversation()
  }

  researchMessage.textContent = 'جارٍ إعداد البحث...'

  await submitMessage(prompt, cover)

  researchMessage.textContent = 'تم إرسال طلب البحث.'
})

// إرسال الرسائل من النموذج
form.addEventListener('submit', async event => {
  event.preventDefault()

  if (sending) return

  let message = input.value.trim()

  if (selectedFileText) {
    message += `

اسم الملف المرفق: ${selectedFileName}

محتوى الملف:
${selectedFileText}

يرجى الاعتماد على محتوى الملف في الإجابة.
`
  }

  if (!message) {
    if (selectedFileText) {
      message = 'حلل الملف المرفق واشرح محتواه بصورة أكاديمية منظمة.'
    } else {
      return
    }
  }

  input.value = ''
  selectedFileText = ''
  selectedFileName = ''
  fileInput.value = ''
  fileMessage.textContent = ''

  await submitMessage(message)
})

// قراءة الملف عند اختياره
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0]

  if (!file) return

  fileMessage.textContent = 'جارٍ قراءة الملف...'

  try {
    const result = await extractTextFromFile(file)

    selectedFileText = result.text
    selectedFileName = file.name

    fileMessage.textContent = result.wasLimited
      ? 'تمت قراءة الملف، لكن تم الاقتصار على أول 20,000 حرف.'
      : 'تمت قراءة الملف بنجاح: ' + file.name
  } catch (error) {
    selectedFileText = ''
    selectedFileName = ''
    fileMessage.textContent = error.message
  }
})

// بدء محادثة جديدة
newChatButton.addEventListener('click', createConversation)

// خدمات الصفحة
document.querySelectorAll('.service').forEach(service => {
  service.addEventListener('click', () => {
    input.value = service.dataset.prompt || ''
    input.focus()
  })
})

// إنشاء فقرة Word
function wordParagraph(text, options = {}) {
  return new Paragraph({
    alignment: options.alignment || AlignmentType.RIGHT,
    spacing: {
      after: options.after ?? 250
    },
    children: [
      new TextRun({
        text: String(text || ' '),
        rightToLeft: true,
        font: 'Arial',
        size: options.size || 26,
        bold: options.bold || false
      })
    ]
  })
}

// غلاف Word
function createWordCover(cover) {
  if (!cover) return []

  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 350 },
      children: [
        new TextRun({
          text: cover.university,
          bold: true,
          rightToLeft: true,
          font: 'Arial',
          size: 34
        })
      ]
    }),
    wordParagraph(cover.college, {
      alignment: AlignmentType.CENTER,
      size: 30,
      bold: true,
      after: 250
    }),
    wordParagraph(cover.department, {
      alignment: AlignmentType.CENTER,
      size: 28,
      bold: true,
      after: 1000
    }),
    wordParagraph(cover.title, {
      alignment: AlignmentType.CENTER,
      size: 36,
      bold: true,
      after: 1300
    }),
    wordParagraph('اسم الطالب: ' + cover.student, {
      size: 28,
      after: 400
    }),
    wordParagraph('اسم المشرف: ' + cover.supervisor, {
      size: 28,
      after: 900
    }),
    wordParagraph(cover.year, {
      alignment: AlignmentType.CENTER,
      size: 30,
      bold: true
    })
  ]
}

// تصدير Word
async function downloadWord(text, index, cover = null) {
  try {
    const contentParagraphs = String(text)
      .split('\n')
      .map(line => wordParagraph(line || ' '))

    const footer = new Footer({
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new TextRun({
              children: [PageNumber.CURRENT]
            })
          ]
        })
      ]
    })

    const sections = []

    if (cover) {
      sections.push({
        properties: {
          type: SectionType.NEXT_PAGE
        },
        children: createWordCover(cover)
      })
    }

    sections.push({
      properties: {
        type: cover ? SectionType.NEXT_PAGE : SectionType.CONTINUOUS,
        pageNumberStart: 1
      },
      footers: {
        default: footer
      },
      children: contentParagraphs
    })

    const docxDocument = new Document({
      sections
    })

    const blob = await Packer.toBlob(docxDocument)

    const url = URL.createObjectURL(blob)
    const link = window.document.createElement('a')

    link.href = url
    link.download = `research-${index + 1}.docx`
    link.click()

    URL.revokeObjectURL(url)
  } catch (error) {
    console.error('Word export error:', error)
    alert('تعذر إنشاء ملف Word: ' + error.message)
  }
}

// غلاف PDF
function createPDFCover(cover) {
  if (!cover) return ''

  return `
    <section class="cover-page">
      <div class="cover-university">
        <h2>${escapeHTML(cover.university)}</h2>
        <h3>${escapeHTML(cover.college)}</h3>
        <h3>${escapeHTML(cover.department)}</h3>
      </div>

      <div class="cover-main">
        <h1>${escapeHTML(cover.title)}</h1>
      </div>

      <div class="cover-details">
        <p>اسم الطالب: ${escapeHTML(cover.student)}</p>
        <p>اسم المشرف: ${escapeHTML(cover.supervisor)}</p>
      </div>

      <div class="cover-year">
        <h3>${escapeHTML(cover.year)}</h3>
      </div>
    </section>
  `
}

// تصدير PDF عبر الطباعة

function downloadPDF(text, index, cover = null) {
  const printWindow = window.open('', '_blank');

  if (!printWindow) {
    alert('يرجى السماح بفتح النوافذ المنبثقة.');
    return;
  }

  const coverHTML = createPDFCover(cover);

  printWindow.document.open();

  printWindow.document.write(`
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<title>${escapeHTML(cover?.title || 'المحتوى')}</title>

<style>
@page {
  size: A4;
  margin: 0;
}

* {
  box-sizing: border-box;
}

html, body {
  direction: rtl;
  text-align: right;
  font-family: Arial, Tahoma, sans-serif;
  color: #172b4d;
  margin: 0;
  padding: 0;
  line-height: 2;
}

.cover-page {
  height: 297mm;
  width: 210mm;
  padding: 25mm 20mm;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  text-align: center;
  break-after: page;
  page-break-after: always;
}

.cover-university h2 {
  font-size: 23px;
}

.cover-university h3 {
  font-size: 18px;
}

.cover-main h1 {
  font-size: 27px;
  line-height: 1.8;
}

.cover-details {
  text-align: right;
  width: 75%;
  margin: auto;
  font-size: 19px;
}

.cover-year {
  text-align: center;
  font-size: 18px;
}

.content-page {
  width: 210mm;
  min-height: 297mm;
  padding: 20mm;
  position: relative;
  page-break-after: always;
  break-after: page;
}

.content-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 2;
  font-size: 16px;
  padding-bottom: 15mm;
}

.page-number {
  position: absolute;
  bottom: 10mm;
  left: 0;
  right: 0;
  text-align: center;
  font-size: 12px;
}

@media print {
  body {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}
</style>
</head>

<body>
${coverHTML}
<div id="pages"></div>

<script>
const fullText = ${JSON.stringify(text)};
const pagesContainer = document.getElementById('pages');

function createPages() {
  const words = fullText.split(/\\s+/);
  const pageSize = 300;
  let pageNumber = 1;

  for (let i = 0; i < words.length; i += pageSize) {
    const pageWords = words.slice(i, i + pageSize);

    const page = document.createElement('section');
    page.className = 'content-page';

    const content = document.createElement('div');
    content.className = 'content-text';
    content.textContent = pageWords.join(' ');

    const number = document.createElement('div');
    number.className = 'page-number';
    number.textContent = pageNumber;

    page.appendChild(content);
    page.appendChild(number);
    pagesContainer.appendChild(page);

    pageNumber++;
  }
}

window.onload = function() {
  createPages();
  window.focus();
  window.print();
};
<\/script>

</body>
</html>
  `);

  printWindow.document.close();
}



// تسجيل الدخول
authForm.addEventListener('submit', async event => {
  event.preventDefault()

  authMessage.textContent = 'جارٍ تسجيل الدخول...'

  const { data, error } = await supabase.auth.signInWithPassword({
    email: emailInput.value.trim(),
    password: passwordInput.value
  })

  if (error) {
    authMessage.textContent = error.message
    return
  }

  currentUser = data.user
  await showWorkspace()
})

// إنشاء حساب
signupButton.addEventListener('click', async () => {
  authMessage.textContent = 'جارٍ إنشاء الحساب...'

  const { data, error } = await supabase.auth.signUp({
    email: emailInput.value.trim(),
    password: passwordInput.value
  })

  if (error) {
    authMessage.textContent = error.message
    return
  }

  if (data.session) {
    currentUser = data.user
    await showWorkspace()
  } else {
    authMessage.textContent =
      'تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيد التسجيل.'
  }
})

// إظهار مساحة العمل
async function showWorkspace() {
  authSection.hidden = true
  workspace.hidden = false

  userEmail.textContent = currentUser.email || ''

  await loadCloudConversations()

  if (!getActiveChat()) {
    createConversation()
  }
}

// تسجيل الخروج
logoutButton.addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut()

  if (error) {
    alert(error.message)
    return
  }

  currentUser = null
  conversations = []
  activeId = null

  workspace.hidden = true
  authSection.hidden = false
  authMessage.textContent = ''
})

// استعادة الجلسة عند فتح التطبيق
async function initializeApp() {
  const { data, error } = await supabase.auth.getSession()

  if (error) {
    authMessage.textContent = error.message
    return
  }

  if (data.session?.user) {
    currentUser = data.session.user
    await showWorkspace()
  }
}

initializeApp()
