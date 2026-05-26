// ===== ПЕРЕМЕННЫЕ ДЛЯ УПРАВЛЕНИЯ ТЕСТОМ =====
let currentQuestion = 0;
let userAnswers = {};
let userData = {};
let testStarted = false;

// ===== ОСНОВНАЯ ИНИЦИАЛИЗАЦИЯ =====
document.addEventListener('DOMContentLoaded', function() {
    console.log('Документ загружен, инициализация...');
    
    // Проверяем соединение
    updateConnectionStatus();
    window.addEventListener('online', updateConnectionStatus);
    window.addEventListener('offline', updateConnectionStatus);
    
    // Загружаем сохраненный прогресс
    loadProgress();
    
    // Настройка обработчиков событий
    setupEventListeners();
    
    // Создаем слайды для всех вопросов
    createQuestionSlides();
    
    // Показываем первый слайд
    showSlide(1);
});

// ===== СОЗДАНИЕ СЛАЙДОВ ДЛЯ ВОПРОСОВ =====
function createQuestionSlides() {
    const questions = window.questionsData?.questions;
    if (!questions || questions.length === 0) {
        console.error('Нет данных вопросов');
        return;
    }
    
    const sliderWrapper = document.querySelector('.slider-wrapper');
    const questionTemplate = document.getElementById('slide-template');
    
    if (!questionTemplate) {
        console.error('Шаблон вопроса не найден');
        return;
    }
    
    // Удаляем старые слайды вопросов (кроме шаблона)
    document.querySelectorAll('.slide.question-slide').forEach(slide => {
        if (slide.id !== 'slide-template') {
            slide.remove();
        }
    });
    
    // Создаем слайды для каждого вопроса (3-72)
    questions.forEach((question, index) => {
        const newSlide = questionTemplate.cloneNode(true);
        newSlide.id = `slide-${index + 3}`;
        newSlide.dataset.question = index;
        newSlide.classList.remove('active');
        newSlide.style.display = 'none';
        
        // Вставляем перед слайдом с результатами
        const resultSlide = document.getElementById('slide-result');
        if (resultSlide) {
            sliderWrapper.insertBefore(newSlide, resultSlide);
        }
    });
    
    console.log(`Создано ${questions.length} слайдов с вопросами`);
}

// ===== ОБРАБОТЧИКИ СОБЫТИЙ =====
function setupEventListeners() {
    console.log('Настройка обработчиков событий...');
    
    // Форма регистрации
    const registrationForm = document.getElementById('registration-form');
    if (registrationForm) {
        registrationForm.addEventListener('submit', handleRegistrationSubmit);
        
        // Предотвращаем отправку формы по Enter
        registrationForm.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
            }
        });
    }
    
    // Клик на слайд с правилами для перехода к вопросам
    const slide2 = document.getElementById('slide-2');
    if (slide2) {
        slide2.addEventListener('click', handleStartTest);
    }
    
    // Кнопка "Что это значит?"
    const theoryToggle = document.getElementById('theory-toggle');
    if (theoryToggle) {
        theoryToggle.addEventListener('click', toggleTheory);
    }
    
    // Кнопки результатов
    const downloadBtn = document.getElementById('download-btn');
    const shareBtn = document.getElementById('share-btn');
    const restartBtn = document.getElementById('restart-btn');
    
    if (downloadBtn) {
        downloadBtn.addEventListener('click', downloadResult);
    }
    
    if (shareBtn) {
        shareBtn.addEventListener('click', shareResult);
    }
    
    if (restartBtn) {
        restartBtn.addEventListener('click', restartTest);
    }
    
    // Обработка клавиатуры
    document.addEventListener('keydown', handleKeyboardNavigation);
}

// ===== ОБРАБОТКА ФОРМЫ РЕГИСТРАЦИИ =====
function handleRegistrationSubmit(e) {
    e.preventDefault();
    console.log('Обработка формы регистрации...');
    
    // Получаем данные формы
    const fullName = document.getElementById('full-name').value.trim();
    const projectName = document.getElementById('project-name').value.trim();
    const email = document.getElementById('email').value.trim();
    
    // Валидация
    if (!fullName || !projectName || !email) {
        alert('Пожалуйста, заполните все поля');
        return;
    }
    
    if (!validateEmail(email)) {
        alert('Пожалуйста, введите корректный email');
        return;
    }
    
    // Сохраняем данные
    saveUserData(fullName, projectName, email);
    
    // Переходим к слайду с правилами
    showSlide(2);
}

function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// ===== НАЧАТЬ ТЕСТ =====
function handleStartTest() {
    console.log('Начало теста...');
    testStarted = true;
    
    // Показываем первый вопрос (слайд 3)
    showQuestion(0);
}

// ===== СОХРАНЕНИЕ ДАННЫХ ПОЛЬЗОВАТЕЛЯ =====
function saveUserData(fullName, projectName, email) {
    userData = {
        fullName: fullName,
        projectName: projectName,
        email: email,
        date: new Date().toISOString(),
        timestamp: Date.now()
    };
    
    localStorage.setItem('userData', JSON.stringify(userData));
    console.log('Данные пользователя сохранены:', userData);
}

// ===== ПОКАЗАТЬ ВОПРОС =====
function showQuestion(questionIndex) {
    const questions = window.questionsData?.questions;
    if (!questions || questionIndex >= questions.length) {
        showResults();
        return;
    }
    
    currentQuestion = questionIndex;
    const question = questions[questionIndex];
    const slideId = `slide-${questionIndex + 3}`;
    
    // Находим слайд вопроса
    const questionSlide = document.getElementById(slideId);
    
    if (!questionSlide) {
        console.error('Слайд вопроса не найден:', slideId);
        return;
    }
    
    // Показываем слайд
    showSlide(questionIndex + 3);
    
    // Обновляем контент вопроса
    updateQuestionContent(questionSlide, question, questionIndex);
}

function updateQuestionContent(slide, question, questionIndex) {
    // Обновляем счетчик
    const currentNumber = slide.querySelector('.current-question');
    const totalNumber = slide.querySelector('.total-questions');
    if (currentNumber) currentNumber.textContent = questionIndex + 1;
    if (totalNumber) totalNumber.textContent = window.questionsData.questions.length;
    
    // Обновляем прогресс-бар
    const progressFill = slide.querySelector('.progress-fill');
    if (progressFill) {
        const progress = ((questionIndex + 1) / window.questionsData.questions.length) * 100;
        progressFill.style.width = `${progress}%`;
    }
    
    // Обновляем текст вопроса
    const questionText = slide.querySelector('.question-text');
    if (questionText) {
        questionText.textContent = question.text;
    }
    
    // Обновляем варианты ответов
    const answersGrid = slide.querySelector('.answers-grid');
    if (answersGrid) {
        answersGrid.innerHTML = '';
        
        // Вариант A (слева)
        const optionA = createAnswerOption('A', question.optionA, questionIndex);
        // Вариант B (справа)
        const optionB = createAnswerOption('B', question.optionB, questionIndex);
        
        answersGrid.appendChild(optionA);
        answersGrid.appendChild(optionB);
    }
}

function createAnswerOption(optionKey, optionData, questionIndex) {
    const div = document.createElement('div');
    div.className = 'answer-option';
    div.dataset.option = optionKey;
    div.dataset.value = optionData.value;
    
    // Проверяем, выбран ли этот ответ
    if (userAnswers[questionIndex] === optionKey) {
        div.classList.add('selected');
    }
    
    div.innerHTML = `
        <div class="answer-icon">
            <i class="${optionData.icon}"></i>
        </div>
        <div class="answer-text">${optionData.text}</div>
    `;
    
    // Добавляем обработчик клика
    div.addEventListener('click', () => selectAnswer(questionIndex, optionKey, optionData.value));
    
    return div;
}

// ===== ВЫБОР ОТВЕТА =====
function selectAnswer(questionIndex, optionKey, value) {
    console.log(`Выбран ответ на вопрос ${questionIndex + 1}: ${optionKey} (${value})`);
    
    // Сохраняем ответ
    userAnswers[questionIndex] = optionKey;
    
    // Визуально выделяем выбранный ответ
    const slideId = `slide-${questionIndex + 3}`;
    const questionSlide = document.getElementById(slideId);
    
    if (questionSlide) {
        const answers = questionSlide.querySelectorAll('.answer-option');
        answers.forEach(answer => answer.classList.remove('selected'));
        
        const selectedAnswer = questionSlide.querySelector(`[data-option="${optionKey}"]`);
        if (selectedAnswer) selectedAnswer.classList.add('selected');
    }
    
    // Сохраняем прогресс
    saveProgress();
    
    // Автоматический переход к следующему вопросу через 0.5 сек
    setTimeout(() => {
        if (questionIndex < window.questionsData.questions.length - 1) {
            showQuestion(questionIndex + 1);
        } else {
            showResults();
        }
    }, 500);
}

// ===== РАСЧЕТ РЕЗУЛЬТАТОВ ПО ТЕХНИЧЕСКОМУ ЗАДАНИЮ =====
function calculateResults() {
    const questions = window.questionsData?.questions;
    if (!questions) return null;
    
    const counts = {
        E: 0, I: 0,
        S: 0, N: 0,
        T: 0, F: 0,
        J: 0, P: 0
    };
    
    // Считаем ответы
    questions.forEach((question, index) => {
        const answer = userAnswers[index];
        if (answer === 'A') {
            counts[question.optionA.value]++;
        } else if (answer === 'B') {
            counts[question.optionB.value]++;
        }
    });
    
    // Определяем тип личности ПО ТЕХНИЧЕСКОМУ ЗАДАНИЮ
    let personalityType = '';
    let typeComponents = [];
    let displayType = '';
    
    // 1. Направленность (E/I) - Амбиверт если равны
    if (counts.E > counts.I) {
        personalityType += 'E';
        typeComponents.push('E');
        displayType += 'E ';
    } else if (counts.E < counts.I) {
        personalityType += 'I';
        typeComponents.push('I');
        displayType += 'I ';
    } else {
        personalityType += 'EI';
        typeComponents.push('EI');
        displayType += 'E\\I ';
    }
    
    // 2. Восприятие (S/N) - Амбиверт если равны
    if (counts.S > counts.N) {
        personalityType += 'S';
        typeComponents.push('S');
        displayType += 'S ';
    } else if (counts.S < counts.N) {
        personalityType += 'N';
        typeComponents.push('N');
        displayType += 'N ';
    } else {
        personalityType += 'SN';
        typeComponents.push('SN');
        displayType += 'S\\N ';
    }
    
    // 3. Мышление (T/F) - Амбиверт если равны
    if (counts.T > counts.F) {
        personalityType += 'T';
        typeComponents.push('T');
        displayType += 'T ';
    } else if (counts.T < counts.F) {
        personalityType += 'F';
        typeComponents.push('F');
        displayType += 'F ';
    } else {
        personalityType += 'TF';
        typeComponents.push('TF');
        displayType += 'T\\F ';
    }
    
    // 4. Поведение (J/P) - Амбиверт если равны
    if (counts.J > counts.P) {
        personalityType += 'J';
        typeComponents.push('J');
        displayType += 'J';
    } else if (counts.J < counts.P) {
        personalityType += 'P';
        typeComponents.push('P');
        displayType += 'P';
    } else {
        personalityType += 'JP';
        typeComponents.push('JP');
        displayType += 'J\\P';
    }
    
    // Определяем возможные типы (если есть смешанные) ДЛЯ ХЭШТЕГОВ
    const possibleTypes = getPossibleTypes(typeComponents);
    
    // Получаем хэштеги для всех возможных типов
    const hashtags = getAllHashtags(possibleTypes);
    
    // Получаем описания для отображения
    const fullDescriptions = getFullTypeDescriptions(typeComponents);
    
    return {
        type: personalityType,
        displayType: displayType.trim(),
        possibleTypes: possibleTypes,
        counts: counts,
        fullDescriptions: fullDescriptions,
        hashtags: hashtags,
        typeComponents: typeComponents
    };
}

// ===== ПОЛУЧЕНИЕ ВОЗМОЖНЫХ ТИПОВ ДЛЯ ХЭШТЕГОВ =====
function getPossibleTypes(typeComponents) {
    const possibleTypes = [];
    
    // Создаем все возможные комбинации
    const components = typeComponents.map(comp => {
        if (comp.length === 2) {
            return [comp[0], comp[1]];
        }
        return [comp];
    });
    
    // Рекурсивно генерируем все комбинации
    function generateCombinations(index, current) {
        if (index === components.length) {
            possibleTypes.push(current);
            return;
        }
        
        for (let option of components[index]) {
            generateCombinations(index + 1, current + option);
        }
    }
    
    generateCombinations(0, '');
    return possibleTypes;
}

// ===== ПОЛУЧЕНИЕ ВСЕХ ХЭШТЕГОВ ДЛЯ ВОЗМОЖНЫХ ТИПОВ =====
function getAllHashtags(possibleTypes) {
    const allHashtags = [];
    const seenHashtags = new Set();
    
    possibleTypes.forEach(type => {
        const hashtags = window.questionsData.typeHashtags[type];
        if (hashtags) {
            hashtags.forEach(tag => {
                if (!seenHashtags.has(tag)) {
                    seenHashtags.add(tag);
                    allHashtags.push(tag);
                }
            });
        }
    });
    
    return allHashtags;
}

// ===== ПОЛУЧЕНИЕ ПОЛНЫХ ОПИСАНИЙ ТИПОВ =====
function getFullTypeDescriptions(typeComponents) {
    const descriptions = [];
    const fullDescriptions = window.questionsData.fullTypeDescriptions;
    
    typeComponents.forEach(component => {
        if (fullDescriptions[component]) {
            descriptions.push({
                component: component,
                description: fullDescriptions[component]
            });
        }
    });
    
    return descriptions;
}

// ===== ПОКАЗАТЬ РЕЗУЛЬТАТЫ =====
function showResults() {
    console.log('Показ результатов...');
    
    const results = calculateResults();
    if (!results) {
        alert('Ошибка расчета результатов');
        return;
    }
    
    // Показываем тип С ПРОБЕЛАМИ И СЛЭШАМИ
    const resultTypeElement = document.getElementById('result-type');
    if (resultTypeElement) {
        resultTypeElement.textContent = results.displayType;
    }
    
    // УДАЛЯЕМ блок "Возможные типы" если он есть
    const possibleTypesElement = document.getElementById('possible-types');
    if (possibleTypesElement) {
        possibleTypesElement.remove();
    }
    
    // Показываем описания типов
    const typeDescriptionsElement = document.getElementById('type-descriptions');
    if (!typeDescriptionsElement) {
        // Создаем контейнер если его нет
        const resultContainer = document.querySelector('.result-container');
        if (resultContainer) {
            const newTypeDescriptions = document.createElement('div');
            newTypeDescriptions.id = 'type-descriptions';
            newTypeDescriptions.className = 'type-descriptions';
            
            const resultType = document.getElementById('result-type');
            if (resultType && resultType.parentNode) {
                resultType.parentNode.insertBefore(newTypeDescriptions, resultType.nextSibling);
            }
        }
    }
    
    // Заполняем описания типов
    const typeDescriptionsContainer = document.getElementById('type-descriptions');
    if (typeDescriptionsContainer) {
        typeDescriptionsContainer.innerHTML = '';
        
        results.fullDescriptions.forEach(desc => {
            const descElement = document.createElement('div');
            descElement.className = 'type-description';
            
            // Выделяем первую часть текста (тип) жирным
            const descText = desc.description;
            const firstParen = descText.indexOf(')');
            const boldPart = descText.substring(0, firstParen + 1);
            const restPart = descText.substring(firstParen + 2);
            
            descElement.innerHTML = `
                <div class="type-description-text">
                    <strong>${boldPart}</strong> ${restPart}
                </div>
            `;
            typeDescriptionsContainer.appendChild(descElement);
        });
    }
    
    // Показываем хэштеги БЕЗ ПРОКРУТКИ
    const hashtagsContainer = document.getElementById('hashtags-container');
    if (hashtagsContainer) {
        hashtagsContainer.innerHTML = '';
        hashtagsContainer.style.maxHeight = 'none';
        hashtagsContainer.style.overflowY = 'visible';
        
        results.hashtags.forEach(hashtag => {
            const hashtagElement = document.createElement('div');
            hashtagElement.className = 'hashtag';
            hashtagElement.textContent = hashtag;
            hashtagsContainer.appendChild(hashtagElement);
        });
    }
    
    // Показываем слайд с результатами
    showSlide('result');
    
    // Сохраняем результаты
    saveResults(results);
    
    // Отправляем на сервер если есть интернет
    if (navigator.onLine) {
        sendResultsToServer(results);
    }
}

// ===== ОБНОВЛЕНИЕ УВЕДОМЛЕНИЯ ОБ ОФЛАЙНЕ =====
function updateOfflineNotice() {
    const offlineNotice = document.getElementById('offline-notice');
    if (offlineNotice) {
        if (!navigator.onLine) {
            offlineNotice.style.display = 'flex';
        } else {
            offlineNotice.style.display = 'none';
        }
    }
}

// ===== СОХРАНЕНИЕ РЕЗУЛЬТАТОВ =====
function saveResults(results) {
    const allResults = {
        userData: userData,
        answers: userAnswers,
        questions: window.questionsData.questions,
        results: results,
        timestamp: new Date().toISOString()
    };
    
    localStorage.setItem('testResults', JSON.stringify(allResults));
    console.log('Результаты сохранены локально');
}

// ===== СКАЧИВАНИЕ РЕЗУЛЬТАТА =====
function downloadResult() {
    const results = calculateResults();
    if (!results) return;
    
    // Формируем текст для файла
    let fileContent = `РЕЗУЛЬТАТ ПСИХОЛОГИЧЕСКОГО ТЕСТИРОВАНИЯ\n`;
    fileContent += `========================================\n\n`;
    
    if (userData.fullName) fileContent += `Имя: ${userData.fullName}\n`;
    if (userData.projectName) fileContent += `Проект: ${userData.projectName}\n`;
    if (userData.email) fileContent += `Email: ${userData.email}\n`;
    fileContent += `Дата прохождения: ${new Date().toLocaleDateString('ru-RU')}\n\n`;
    
    fileContent += `ВАШ ПСИХОЛОГИЧЕСКИЙ ТИП: ${results.displayType}\n\n`;
    
    // Добавляем описания типов
    fileContent += `ОПИСАНИЕ ТИПА:\n`;
    results.fullDescriptions.forEach(desc => {
        fileContent += `${desc.description}\n\n`;
    });
    
    fileContent += `ХАРАКТЕРИСТИКИ:\n`;
    results.hashtags.forEach(tag => {
        fileContent += `${tag}\n`;
    });
    
    fileContent += `\n\nСТАТИСТИКА ОТВЕТОВ:\n`;
    fileContent += `E (Экстраверсия): ${results.counts.E}\n`;
    fileContent += `I (Интроверсия): ${results.counts.I}\n`;
    fileContent += `S (Сенсорика): ${results.counts.S}\n`;
    fileContent += `N (Интуиция): ${results.counts.N}\n`;
    fileContent += `T (Логика): ${results.counts.T}\n`;
    fileContent += `F (Этика): ${results.counts.F}\n`;
    fileContent += `J (Рациональность): ${results.counts.J}\n`;
    fileContent += `P (Иррациональность): ${results.counts.P}\n`;
    
    fileContent += `\n\nВОПРОСЫ И ВЫБРАННЫЕ ОТВЕТЫ:\n`;
    fileContent += `========================================\n`;
    
    window.questionsData.questions.forEach((question, index) => {
        const answer = userAnswers[index];
        const answerText = answer === 'A' ? question.optionA.text : 
                          answer === 'B' ? question.optionB.text : 
                          'Нет ответа';
        const answerValue = answer === 'A' ? question.optionA.value : 
                           answer === 'B' ? question.optionB.value : 
                           '-';
        
        fileContent += `\n${index + 1}. ${question.text}\n`;
        fileContent += `   Ответ: ${answerText} (${answerValue})\n`;
    });
    
    // Создаем файл и предлагаем скачать
    try {
        const blob = new Blob([fileContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `Результат_теста_${userData.fullName?.replace(/\s+/g, '_') || 'Пользователь'}_${results.type}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (error) {
        console.error('Ошибка при скачивании:', error);
        alert('Не удалось скачать файл. Пожалуйста, попробуйте еще раз.');
    }
}

// ===== ПОДЕЛИТЬСЯ РЕЗУЛЬТАТОМ =====
function shareResult() {
    const results = calculateResults();
    if (!results) return;
    
    let shareText = `Мой психологический тип личности: ${results.displayType}\n\n`;
    
    results.fullDescriptions.forEach(desc => {
        shareText += `${desc.description.substring(0, 100)}...\n`;
    });
    
    shareText += `\nПройти тест: ${window.location.href}`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Мой психологический тип',
            text: shareText,
            url: window.location.href
        })
        .then(() => console.log('Успешно поделились'))
        .catch(error => {
            if (error.name !== 'AbortError') {
                copyToClipboard(shareText);
            }
        });
    } else {
        copyToClipboard(shareText);
    }
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text)
        .then(() => {
            alert('Текст скопирован в буфер обмена! Вы можете вставить его в мессенджер или соцсети.');
        })
        .catch(err => {
            console.error('Ошибка копирования: ', err);
            alert('Скопируйте текст вручную:\n\n' + text);
        });
}

// ===== ПЕРЕЗАПУСК ТЕСТА =====
function restartTest() {
    if (confirm('Вы уверены, что хотите начать тест заново? Все текущие ответы будут удалены.')) {
        // Сбрасываем данные
        userAnswers = {};
        currentQuestion = 0;
        testStarted = false;
        
        // Очищаем localStorage
        localStorage.removeItem('testProgress');
        localStorage.removeItem('testResults');
        
        // Сбрасываем форму
        const registrationForm = document.getElementById('registration-form');
        if (registrationForm) registrationForm.reset();
        
        // Показываем первый слайд
        showSlide(1);
    }
}

// ===== ТЕОРИЯ MBTI =====
function toggleTheory() {
    const theoryContent = document.getElementById('theory-content');
    if (!theoryContent) return;
    
    if (theoryContent.style.display === 'none' || theoryContent.style.display === '') {
        theoryContent.style.display = 'block';
    } else {
        theoryContent.style.display = 'none';
    }
}

// ===== СТАТУС ПОДКЛЮЧЕНИЯ =====
function updateConnectionStatus() {
    const connectionStatus = document.getElementById('connection-status-header');
    if (!connectionStatus) return;
    
    const statusIndicator = connectionStatus.querySelector('.status-indicator');
    const statusText = connectionStatus.querySelector('.status-text');
    
    if (navigator.onLine) {
        if (statusIndicator) {
            statusIndicator.className = 'status-indicator online';
            statusIndicator.style.backgroundColor = '#34c759';
        }
        if (statusText) statusText.textContent = 'Онлайн';
    } else {
        if (statusIndicator) {
            statusIndicator.className = 'status-indicator offline';
            statusIndicator.style.backgroundColor = '#ff3b30';
        }
        if (statusText) statusText.textContent = 'Офлайн';
        
        // Показываем уведомление если на странице результатов
        if (document.getElementById('slide-result')?.classList.contains('active')) {
            updateOfflineNotice();
        }
    }
}

// ===== КЛАВИАТУРНАЯ НАВИГАЦИЯ =====
function handleKeyboardNavigation(e) {
    if (e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return;
    
    const activeSlide = document.querySelector('.slide.active');
    if (!activeSlide) return;
    
    const slideId = activeSlide.id;
    
    // На слайде регистрации - Enter для отправки формы
    if (slideId === 'slide-1' && e.key === 'Enter') {
        e.preventDefault();
        const form = document.getElementById('registration-form');
        if (form && form.checkValidity()) {
            form.dispatchEvent(new Event('submit'));
        }
    }
    
    // На слайде правил - пробел для начала теста
    if (slideId === 'slide-2' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        handleStartTest();
    }
    
    // На слайде с вопросом - цифры 1 и 2 для выбора ответов
    if (slideId.startsWith('slide-') && slideId !== 'slide-1' && slideId !== 'slide-2' && slideId !== 'slide-result') {
        if (e.key === '1' || e.key === '2') {
            e.preventDefault();
            const optionKey = e.key === '1' ? 'A' : 'B';
            const answerOption = activeSlide.querySelector(`[data-option="${optionKey}"]`);
            
            if (answerOption) {
                answerOption.click();
            }
        }
    }
}

// ===== ЗАГРУЗКА ПРОГРЕССА =====
function loadProgress() {
    try {
        // Загружаем данные пользователя
        const savedUserData = localStorage.getItem('userData');
        if (savedUserData) {
            userData = JSON.parse(savedUserData);
            
            // Заполняем форму
            const fullNameInput = document.getElementById('full-name');
            const projectNameInput = document.getElementById('project-name');
            const emailInput = document.getElementById('email');
            
            if (fullNameInput && userData.fullName) fullNameInput.value = userData.fullName;
            if (projectNameInput && userData.projectName) projectNameInput.value = userData.projectName;
            if (emailInput && userData.email) emailInput.value = userData.email;
        }
        
        // Загружаем ответы
        const savedResults = localStorage.getItem('testResults');
        if (savedResults) {
            const parsed = JSON.parse(savedResults);
            userAnswers = parsed.answers || {};
        }
        
        console.log('Прогресс загружен');
    } catch (error) {
        console.error('Ошибка загрузки прогресса:', error);
    }
}

// ===== СОХРАНЕНИЕ ПРОГРЕССА =====
function saveProgress() {
    const progress = {
        userData: userData,
        answers: userAnswers,
        currentQuestion: currentQuestion,
        timestamp: new Date().toISOString()
    };
    
    localStorage.setItem('testProgress', JSON.stringify(progress));
}

// ===== ОТПРАВКА НА СЕРВЕР =====
function sendResultsToServer(results) {
    console.log('Отправка результатов на сервер:', results);
    // Здесь будет реальная интеграция с Make/Google Sheets
}

// ===== УПРАВЛЕНИЕ СЛАЙДАМИ =====
function showSlide(slideNumber) {
    console.log(`Показываем слайд ${slideNumber}`);
    
    // Скрываем все слайды
    const slides = document.querySelectorAll('.slide');
    slides.forEach(slide => {
        slide.classList.remove('active');
        slide.style.display = 'none';
    });
    
    // Показываем нужный слайд
    let targetSlide;
    if (typeof slideNumber === 'string' && slideNumber === 'result') {
        targetSlide = document.getElementById('slide-result');
    } else {
        targetSlide = document.getElementById(`slide-${slideNumber}`);
    }
    
    if (targetSlide) {
        targetSlide.classList.add('active');
        targetSlide.style.display = 'block';
        
        // Если это слайд с результатами, обновляем статус офлайн
        if (targetSlide.id === 'slide-result') {
            updateOfflineNotice();
        }
        
        // Прокручиваем к началу слайда
        window.scrollTo(0, 0);
    } else {
        console.error('Слайд не найден:', slideNumber);
    }
}

// Экспортируем функции для отладки
window.testApp = {
    showResults,
    calculateResults,
    restartTest,
    downloadResult,
    shareResult,
    userData,
    userAnswers
};