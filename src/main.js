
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
  PageBreak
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

        <div class="research-builder">
          <h3>📖 إنشاء بحث أو تقرير أكاديمي</h3>

          <label for="research-type">نوع العمل</label>
          <select id="research-type">
            <option value="بحث">بحث</option>
            <option value="تقرير">تقرير</option>
          </select>

          <label for="research-title">اسم البحث أو التقرير</label>
          <input id="research-title" type="text"
            placeholder="اكتب اسم البحث أو التقرير">

          <label for="university-name">اسم الجامعة</label>
          <input id="university-name" type="text"
            value="جامعة الموصل">

          <label for="college-name">اسم الكلية</label>
          <input id="college-name" type="text"
            value="كلية الآداب">

          <label for="department-name">اسم القسم</label>
          <input id="department-name" type="text"
            value="قسم معلومات وتقنيات المعرفة">

          <label for="student-name">اسم الطالب</label>
          <input id="student-name" type="text"
            placeholder="اكتب اسم الطالب">

          <label for="supervisor-name">اسم المشرف</label>
          <input id="supervisor-name" type="text"
            placeholder="اكتب اسم المشرف">

          <label for="academic-year">السنة الدراسية</label>
          <input id="academic-year" type="text"
            placeholder="مثال: 2026 - 2027">

          <label for="research-pages">عدد الصفحات</label>
          <input id="research-pages" type="number"
            min="3" max="50" value="10">

          <label for="research-level">المستوى الدراسي</label>
          <select id="research-level">
            <option value="بحث جامعي">بحث جامعي</option>
            <option value="بحث دبلوم">بحث دبلوم</option>
            <option value="بحث بكالوريوس">بحث بكالوريوس</option>
            <option value="بحث دراسات عليا">بحث دراسات عليا</option>
          </select>

          <button id="generate-research" type="button">
            إنشاء البحث أو التقرير
          </button>

          <p id="research-message"></p>
        </div>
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

          <input id="file-input" type="file"
            accept=".pdf,.docx,.txt">

          <p id="file-message"></p>

          <input id="question"
            placeholder="اكتب سؤالك أو اكتب سؤالك عن الملف...">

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
workspace.prepend(saveMessage)

const logoutButton = document.querySelector('#logout-button')
const userEmail = document.querySelector('#user-email')

const input = document.querySelector('#question')
const fileInput = document.querySelector('#file-input')
const fileMessage = document.querySelector('#file-message')
const messages = document.querySelector('#messages')
const form = document.querySelector('#chat-form')
const sendButton = document.querySelector('#send-button')
const newChatButton = document.querySelector('#new-chat')
const historyList = document.querySelector('#history-list')

const researchType = document.querySelector('#research-type')
const researchTitle = document.querySelector('#research-title')
const universityName = document.querySelector('#university-name')
const collegeName = document.querySelector('#college-name')
const departmentName = document.querySelector('#department-name')
const studentName = document.querySelector('#student-name')
const supervisorName = document.querySelector('#supervisor-name')
const academicYear = document.querySelector('#academic-year')
const researchPages = document.querySelector('#research-pages')
const researchLevel = document.querySelector('#research-level')
const generateResearchButton = document.querySelector('#generate-research')
const researchMessage = document.querySelector('#research-message')

const STORAGE_KEY = 'mosaed_ai_conversations'
const OLD_KEY = 'mosaed_ai_chat_history'

const MAX_FILE_TEXT = 20000
const MAX_FILE_SIZE = 10 * 1024 * 1024

let conversations = []
let activeId = null
let currentUser = null

// بيانات الغلاف التي ستربط بالبحث القادم
let pendingCoverData = null

// حفظ المحادثات محلياً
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

// حفظ المحادثة في Supabase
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

// تحميل المحادثات من Supabase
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

// إنشاء محادثة جديدة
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

// استخراج النص من الملفات
async function extractTextFromFile(file) {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error('حجم الملف أكبر من 10 ميغابايت.')
  }

  const extension = file.name
    .split('.')
    .pop()
    .toLowerCase()

  let extractedText = ''

  if (extension === 'txt') {
    extractedText = await file.text()
  }

  else if (extension === 'docx') {
    const arrayBuffer = await file.arrayBuffer()

    const result = await mammoth.extractRawText({
      arrayBuffer
    })

    extractedText = result.value
  }

  else if (extension === 'pdf') {
    const arrayBuffer = await file.arrayBuffer()

    const pdf = await pdfjsLib.getDocument({
      data: arrayBuffer
    }).promise

    const pages = []

    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {
      const page = await pdf.getPage(pageNumber)
      const content = await page.getTextContent()

      const pageText = content.items
        .map(item => item.str || '')
        .join(' ')

      pages.push(pageText)
    }

    extractedText = pages.join('\n\n')

    await pdf.destroy()
  }

  else {
    throw new Error(
      'نوع الملف غير مدعوم. استخدم PDF أو DOCX أو TXT.'
    )
  }

  extractedText = extractedText.trim()

  if (!extractedText) {
    throw new Error(
      'لم أتمكن من استخراج نص من الملف. قد يكون PDF عبارة عن صور ممسوحة ضوئياً.'
    )
  }

  const wasLimited = extractedText.length > MAX_FILE_TEXT

  if (wasLimited) {
    extractedText = extractedText.slice(0, MAX_FILE_TEXT)
  }

  return {
    text: extractedText,
    wasLimited
  }
}

// تنظيف النص قبل وضعه داخل HTML
function escapeHTML(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

// إنشاء عناصر غلاف PDF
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
        <p class="cover-type">${escapeHTML(cover.type)} أكاديمي</p>
        <h1>${escapeHTML(cover.title)}</h1>
      </div>

      <div class="cover-details">
        <p><strong>إعداد الطالب:</strong> ${escapeHTML(cover.student)}</p>
        <p><strong>إشراف:</strong> ${escapeHTML(cover.supervisor)}</p>
      </div>

      <div class="cover-year">
        <p>السنة الدراسية</p>
        <h3>${escapeHTML(cover.year)}</h3>
      </div>

    </section>
  `
}

// إنشاء ملف PDF مع الغلاف
function downloadPDF(text, index, cover = null) {
  const printWindow = window.open('', '_blank')

  if (!printWindow) {
    alert('يرجى السماح بفتح النوافذ المنبثقة لتحميل PDF.')
    return
  }

  const safeText = escapeHTML(text)
  const coverHTML = createPDFCover(cover)

  printWindow.document.open()

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8">
      <title>${escapeHTML(
        cover?.title || 'إجابة مساعد AI'
      )}</title>

      <style>
        @page {
          size: A4;
          margin: 20mm;
        }

        body {
          direction: rtl;
          text-align: right;
          font-family: Arial, Tahoma, sans-serif;
          line-height: 2;
          color: #172b4d;
          margin: 0;
        }

        .cover-page {
          min-height: 257mm;
          box-sizing: border-box;
          padding: 20mm 12mm;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          text-align: center;
          page-break-after: always;
          break-after: page;
        }

        .cover-university h2 {
          font-size: 23px;
          margin: 8px 0;
        }

        .cover-university h3 {
          font-size: 18px;
          margin: 6px 0;
        }

        .cover-main {
          margin: 35px 0;
        }

        .cover-type {
          font-size: 22px;
          font-weight: bold;
          margin-bottom: 30px;
        }

        .cover-main h1 {
          font-size: 27px;
          line-height: 1.8;
          margin: 20px 0;
        }

        .cover-details {
          text-align: right;
          width: 75%;
          margin: 0 auto;
          font-size: 19px;
        }

        .cover-details p {
          margin: 15px 0;
        }

        .cover-year {
          margin-top: 35px;
          font-size: 18px;
        }

        .cover-year h3 {
          margin-top: 5px;
        }

        .content {
          white-space: pre-wrap;
          overflow-wrap: anywhere;
          line-height: 2;
          font-size: 16px;
        }

        .content h1 {
          text-align: center;
          margin-bottom: 30px;
        }

        @media print {
          .cover-page {
            page-break-after: always;
          }

          .content {
            padding: 0;
          }
        }
      </style>
    </head>

    <body>
      ${coverHTML}

      <div class="content">
        ${safeText}
      </div>

      <script>
        window.onload = function() {
          window.focus();
          window.print();
        };
      <\/script>
    </body>
    </html>
  `)

  printWindow.document.close()
}

// إنشاء فقرات Word
function createWordParagraph(
  text,
  options = {}
) {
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

// إنشاء غلاف Word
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

    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: cover.college,
          bold: true,
          rightToLeft: true,
          font: 'Arial',
          size: 30
        })
      ]
    }),

    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 700 },
      children: [
        new TextRun({
          text: cover.department,
          bold: true,
          rightToLeft: true,
          font: 'Arial',
          size: 28
        })
      ]
    }),

    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 450 },
      children: [
        new TextRun({
          text: cover.type + ' أكاديمي',
          bold: true,
          rightToLeft: true,
          font: 'Arial',
          size: 34
        })
      ]
    }),

    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 900 },
      children: [
        new TextRun({
          text: cover.title,
          bold: true,
          rightToLeft: true,
          font: 'Arial',
          size: 36
        })
      ]
    }),

    createWordParagraph(
      'إعداد الطالب: ' + cover.student,
      { size: 28, after: 350 }
    ),

    createWordParagraph(
      'إشراف: ' + cover.supervisor,
      { size: 28, after: 700 }
    ),

    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 150 },
      children: [
        new TextRun({
          text: 'السنة الدراسية',
          bold: true,
          rightToLeft: true,
          font: 'Arial',
          size: 28
        })
      ]
    }),

    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 300 },
      children: [
        new TextRun({
          text: cover.year,
          bold: true,
          rightToLeft: true,
          font: 'Arial',
          size: 30
        })
      ]
    }),

    // بدء محتوى البحث في صفحة جديدة
    new Paragraph({
      children: [new PageBreak()]
    })
  ]
}

// إنشاء ملف Word مع الغلاف
async function downloadWord(text, index, cover = null) {
  try {
    const lines = String(text).split('\n')

    const paragraphs = lines.map(line =>
      createWordParagraph(line, {
        size: 26,
        after: 200
      })
    )

    const coverParagraphs = createWordCover(cover)

    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          ...coverParagraphs,

          ...(!cover ? [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { after: 350 },
              children: [
                new TextRun({
                  text: 'مساعد AI',
                  bold: true,
                  rightToLeft: true,
                  font: 'Arial',
                  size: 32
                })
              ]
            })
          ] : []),

          ...paragraphs
        ]
      }]
    })

    const blob = await Packer.toBlob(doc)
    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = url

    const fileName = cover?.title
      ? cover.title.replace(/[\\/:*?"<>|]/g, '-')
      : `mosaed-ai-answer-${index + 1}`

    link.download = `${fileName}.docx`

    document.body.appendChild(link)
    link.click()
    link.remove()

    setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 1000)

  } catch (error) {
    console.error('Word export error:', error)
    alert('تعذر إنشاء ملف Word: ' + error.message)
  }
}

// عرض الرسائل
function renderMessages() {
  messages.replaceChildren()

  const chat = activeConversation()

  if (!chat || chat.messages.length === 0) {
    messages.textContent = 'أهلاً بك! كيف أستطيع مساعدتك؟'
    return
  }

  chat.messages.forEach((item, index) => {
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

      const pdfButton = document.createElement('button')
      pdfButton.type = 'button'
      pdfButton.textContent = '📄 تحميل PDF'

      pdfButton.addEventListener('click', () => {
        downloadPDF(item.text, index, item.cover || null)
      })

      const wordButton = document.createElement('button')
      wordButton.type = 'button'
      wordButton.textContent = '📝 تحميل Word'

      wordButton.addEventListener('click', () => {
        downloadWord(item.text, index, item.cover || null)
      })

      box.append(copyButton, pdfButton, wordButton)
    }

    messages.appendChild(box)
  })
}

// عرض سجل المحادثات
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
      if (!currentUser) return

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

// إظهار مساحة العمل بعد تسجيل الدخول
function showLoggedIn(user) {
  currentUser = user
  authSection.hidden = true
  workspace.hidden = false
  userEmail.textContent = user.email || ''
  authMessage.textContent = ''
}

// تسجيل الدخول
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
    authMessage.textContent =
      'تعذر تسجيل الدخول: ' + error.message
    return
  }

  showLoggedIn(data.user)
  await loadCloudConversations()
}

authForm.addEventListener('submit', async event => {
  event.preventDefault()
  await signIn()
})

// إنشاء حساب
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

// تسجيل الخروج
logoutButton.addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut()

  if (error) {
    alert('تعذر تسجيل الخروج: ' + error.message)
    return
  }

  currentUser = null
  conversations = []
  activeId = null
  pendingCoverData = null

  workspace.hidden = true
  authSection.hidden = false
  authMessage.textContent = 'تم تسجيل الخروج.'
})

// محادثة جديدة
newChatButton.addEventListener('click', () => {
  if (!sendButton.disabled) {
    pendingCoverData = null
    createConversation()
  }
})

// أزرار الخدمات
document.querySelectorAll('.service').forEach(service => {
  service.addEventListener('click', () => {
    pendingCoverData = null
    input.value = service.dataset.prompt
    input.focus()
  })
})

// إنشاء بحث أو تقرير أكاديمي
generateResearchButton.addEventListener('click', () => {
  const type = researchType.value
  const title = researchTitle.value.trim()
  const university = universityName.value.trim()
  const college = collegeName.value.trim()
  const department = departmentName.value.trim()
  const student = studentName.value.trim()
  const supervisor = supervisorName.value.trim()
  const year = academicYear.value.trim()
  const pages = Number(researchPages.value)
  const level = researchLevel.value

  if (!title) {
    researchMessage.textContent =
      'يرجى كتابة اسم البحث أو التقرير.'
    researchTitle.focus()
    return
  }

  if (
    !university ||
    !college ||
    !department ||
    !student ||
    !supervisor ||
    !year
  ) {
    researchMessage.textContent =
      'يرجى إكمال جميع بيانات صفحة الغلاف.'
    return
  }

  if (!Number.isInteger(pages) || pages < 3 || pages > 50) {
    researchMessage.textContent =
      'عدد الصفحات يجب أن يكون بين 3 و50 صفحة.'
    researchPages.focus()
    return
  }

  if (!currentUser) {
    researchMessage.textContent =
      'يرجى تسجيل الدخول أولاً.'
    return
  }

  // حفظ بيانات الغلاف لربطها بإجابة المساعد
  pendingCoverData = {
    type,
    title,
    university,
    college,
    department,
    student,
    supervisor,
    year,
    pages,
    level
  }

  const researchPrompt = `
أريد إعداد ${type} أكاديمي متكامل باللغة العربية.

بيانات صفحة الغلاف:

نوع العمل: ${type}
اسم ${type}: ${title}
اسم الجامعة: ${university}
اسم الكلية: ${college}
اسم القسم: ${department}
اسم الطالب: ${student}
اسم المشرف: ${supervisor}
السنة الدراسية: ${year}

المستوى الدراسي: ${level}
عدد الصفحات المطلوب: ${pages} صفحة تقريباً.

ابدأ بصفحة غلاف مستقلة ومنظمة تتضمن جميع البيانات المذكورة أعلاه.

بعد صفحة الغلاف اكتب ${type} بأسلوب أكاديمي واضح ومنظم.

نظم المحتوى وفق الهيكل المناسب لنوع العمل المختار:

1. المقدمة.
2. موضوع العمل وأهميته.
3. الأهداف.
4. المحتوى الرئيسي مقسماً إلى مباحث ومطالب أو عناوين مناسبة.
5. الخاتمة.
6. النتائج.
7. التوصيات.
8. قائمة المصادر والمراجع.

تعليمات مهمة:
- اجعل المحتوى مناسباً للمستوى الدراسي المحدد.
- اشرح الموضوع بتفصيل علمي مناسب.
- لا تكرر الأفكار لمجرد زيادة عدد الصفحات.
- لا تخترع أسماء كتب أو مؤلفين أو دور نشر أو أرقام صفحات أو روابط.
- لا تضع بيانات غير موجودة في صفحة الغلاف.
- ميّز بين المعلومات الموثقة والتحليل والاستنتاج.
- اجعل العمل مترابطاً ومناسباً للتقديم الجامعي.
- إذا تعذر إكمال العمل في إجابة واحدة، ابدأ بالأجزاء الأولى وحدد بوضوح أين يجب أن نكمل.
`

  input.value = researchPrompt

  researchMessage.textContent =
    'تم تجهيز طلب ' + type + ' وإرساله للمساعد.'

  form.requestSubmit()
})

// إرسال السؤال أو محتوى الملف
form.addEventListener('submit', async event => {
  event.preventDefault()

  const question = input.value.trim()
  const selectedFile = fileInput.files[0]

  if (
    (!question && !selectedFile) ||
    sendButton.disabled ||
    !currentUser
  ) {
    return
  }

  sendButton.disabled = true
  generateResearchButton.disabled = true
  sendButton.textContent = 'جارٍ تجهيز الطلب...'
  fileMessage.textContent = ''

  let finalMessage = question

  try {
    if (selectedFile) {
      fileMessage.textContent = 'جارٍ قراءة الملف...'

      const result = await extractTextFromFile(selectedFile)

      finalMessage =
        (question || 'اقرأ محتوى الملف وساعدني في فهمه والإجابة عن أسئلتي حوله.') +
        '\n\nمحتوى الملف (' + selectedFile.name + '):\n\n' +
        result.text

      if (result.wasLimited) {
        fileMessage.textContent =
          'تم استخراج النص، لكن أُرسل أول 20 ألف حرف فقط.'
      } else {
        fileMessage.textContent =
          'تمت قراءة الملف بنجاح: ' + selectedFile.name
      }
    }

    if (!activeConversation()) {
      createConversation()
    }

    const chat = activeConversation()

    // ربط بيانات الغلاف بالرسالة الحالية
    const coverData = pendingCoverData
    pendingCoverData = null

    chat.messages.push({
      role: 'user',
      text: question
        ? question + (selectedFile ? '\n📎 الملف: ' + selectedFile.name : '')
        : '📎 الملف: ' + selectedFile.name,
      ...(coverData ? { cover: coverData } : {})
    })

    if (chat.title === 'محادثة جديدة') {
      chat.title = (
        coverData?.title ||
        question ||
        selectedFile?.name ||
        'محادثة جديدة'
      ).slice(0, 35)
    }

    chat.updatedAt = Date.now()

    saveLocal()
    await saveCloud(chat)
    renderAll()

    input.value = ''
    fileInput.value = ''

    const loading = document.createElement('p')
    loading.textContent = '🤖 مساعد AI: جارٍ إعداد الإجابة...'
    messages.appendChild(loading)

    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: finalMessage
      })
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'حدث خطأ أثناء الطلب.')
    }

    chat.messages.push({
      role: 'assistant',
      text: data.reply || 'لم يصل رد.',
      ...(coverData ? { cover: coverData } : {})
    })

  } catch (error) {
    const chat = activeConversation()

    if (chat) {
      chat.messages.push({
        role: 'assistant',
        text: '⚠️ ' + error.message
      })
    } else {
      fileMessage.textContent = '⚠️ ' + error.message
    }

  } finally {
    const chat = activeConversation()

    if (chat) {
      chat.updatedAt = Date.now()
      saveLocal()
      await saveCloud(chat)
      renderAll()
    }

    sendButton.disabled = false
    generateResearchButton.disabled = false
    sendButton.textContent = 'إرسال'
    researchMessage.textContent = ''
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
    pendingCoverData = null
    workspace.hidden = true
    authSection.hidden = false
  }
})
