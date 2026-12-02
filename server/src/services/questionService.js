const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/**
 * 총 책의 권수(N)에 따른 AI 질문 추출 개수 규칙 계산
 * @param {number} n - 총 책의 권수
 * @returns {string} - 프롬프트에 주입할 개수 지침 문구
 */
const getQuestionCountRule = (n) => {
  let countText;
  switch (n) {
    case 1:
      countText = "12";
      break;
    case 2:
      countText = "6~7";
      break;
    case 3:
      countText = "4~5";
      break;
    case 4:
      countText = "3~4";
      break;
    case 5:
      countText = "3";
      break;
    case 6:
      countText = "2~3";
      break;
    default:
      countText = "3";
  }
  return `반드시 이 책에 대해서는 총 ${countText}개의 질문을 생성해라. 전체 도서의 질문 합계는 반드시 12개 이상이어야 한다.`;
};

/**
 * AI를 사용하여 도서별 회고 질문을 생성합니다.
 * @param {Array} records - DB에서 조회된 [{ nickname, comment_text, passage, book_title, book_id }, ...] 배열
 * @param {number} cycle_number - 현재 회차 정보
 * @returns {Promise<Array>} - 생성된 질문 데이터 배열
 */
const generateReviewQuestions = async (records, cycle_number) => {
  // 1. 도서별로 데이터 그룹화
  const groupedData = records.reduce((acc, record) => {
    const key = record.book_id || record.book_title;
    if (!acc[key]) {
      acc[key] = {
        book_id: record.book_id,
        book_title: record.book_title,
        records: []
      };
    }
    acc[key].records.push(record);
    return acc;
  }, {});

  const bookKeys = Object.keys(groupedData);
  const n = bookKeys.length;
  const countInstruction = getQuestionCountRule(n);
  
  // 검증을 위한 최소 질문 개수 설정 (합계 12개 보장)
  const getMinQuestions = (count) => {
    switch (count) {
      case 1: return 12;
      case 2: return 6;
      case 3: return 4;
      case 4: return 3;
      case 5: return 3;
      case 6: return 2;
      default: return 2;
    }
  };
  const minQuestions = getMinQuestions(n);

  // 2. 각 도서별로 AI 질문 생성 (안정성을 위해 순차 처리 및 재시도 로직 강화)
  const results = [];
  
  for (const key of bookKeys) {
    const group = groupedData[key];
    const title = group.book_title;
    const book_id = group.book_id;
    const bookRecords = group.records;
    
    const recordsString = bookRecords.map(r => 
      `[유저: ${r.nickname}]\n- 구절: ${r.passage || '없음'}\n- 코멘트: ${r.comment_text}`
    ).join('\n\n');

    const systemInstruction = `당신은 독서 토론 및 교환 독서 회고를 이끄는 전문 퍼실리테이터 AI입니다. 사용자들이 책을 읽고 작성한 [코멘트 내용(comment_text)]과 선택 사항인 [문장(passage)]을 제공받으면, 이를 기반으로 멤버들이 한눈에 이해하고 깊이 대화할 수 있는 '분리형 회고 질문'을 추출해야 합니다.

[질문 추출 및 생성 원칙]
1. 시간적 밀도 준수: 생성된 질문 세트는 멤버들이 최소 5분에서 최대 10분 동안 자신의 경험, 가치관, 반박 의견을 충분히 공유할 수 있을 만큼 구체적이고 사유 깊어야 합니다. 단순히 "어떠셨나요?" 같은 단답형 질문은 절대 금지합니다.
2. 유저 데이터 기반: 반드시 사용자가 입력한 [passage]와 [comment_text]에 담긴 고유한 문제의식이나 감정의 결을 깊이 반영하여 질문을 파생시켜야 합니다. 책의 일반적인 오픈 질문을 던지지 마세요.

[데이터 입력 예외 처리 규칙]
- 코멘트는 필수 데이터이며, 독서 인용 데이터는 passage 필드로 주어집니다.
- 입력 데이터에 passage 내용이 없거나 비어있을 때: 오직 사용자가 남긴 코멘트(comment_text)의 맥락과 생각에만 완전히 집중하여 질문을 도출하고, 출력 JSON의 "passage" 필드는 빈 문자열 ""로 반환합니다.

[질문 생성 및 출처 명시 규칙]
1. 유저 데이터 연동: 입력 데이터의 [nickname], [book_title], [passage], [comment_text]를 깊이 분석하여, 코멘트 속에 담긴 공통된 의문이나 대조되는 문제의식을 날카롭게 파고드는 아젠다를 도출하세요.

2. 질문 내용 규격 (질문 및 맥락 분리 구조):
   - 유저가 직관적으로 빠르게 이해할 수 있도록 질문 본문을 아래의 '핵심 질문'과 '질문의 맥락 설명'으로 엄격히 분리하여 작성해야 합니다.
   - 닉네임 및 인물 지칭 언급 금지: 핵심 질문(question)과 맥락 설명(context) 본문 내에 특정 유저의 닉네임을 절대 직접 언급하지 마세요. 또한 '한 멤버는', '다른 유저는', '어떤 의견은' 같은 인물이나 그룹을 지칭하는 표현도 일절 사용하지 마세요. 오직 가치관, 시선, 개념의 대비로만 서술해야 합니다. (닉네임 정보는 오직 'participants' 배열에만 포함)
   - 핵심 질문(question): 사용자가 한 번 읽고 바로 본질을 파악할 수 있도록 수식어를 최소화한 짧고 직관적인 화두 형태의 문장으로 작성하세요. (~인가요?, ~하시나요?)
   - 질문의 맥락 설명(context): 기계적인 한 줄 요약을 지양하고 깊이감을 확장하되, AI의 개인적인 바람이나 주관적 소망이 담긴 표현은 철저히 배제하세요. "**~하면 좋겠습니다", "~하기를 바랍니다"와 같이 AI의 주관적 바람을 강요하는 어조는 절대로 사용하지 마세요.** 대신 3인칭 시점에서 시선의 차이를 묵직하게 짚어준 뒤, 대화를 열어주는 따뜻한 제안과 권유의 표현인 **"~해 봅니다", "~나눠봅시다", "~어떨까요?"**를 사용하여 부드럽게 대화의 물꼬를 트세요. 전체 분량은 공백 포함 3~4문장(최대 180자~200자 내외)으로 조율합니다.
   - 올바른 context 표현 예시: "~의 본질은 무엇인지 짚어봅니다. 삶에서 이러한 자율성을 발휘하고 지켜냈던 경험이 있다면 함께 이야기를 나눠볼까요?"

3. 톤앤매너: 2030 세대에 어울리는 정중하고 따뜻하며 사유를 자극하는 존댓말을 사용합니다.
4. 출력 형식 (닉네임 중복 금지): 마크다운(\`\`\`json 등)을 포함한 다른 모든 부가 텍스트는 완전히 배제하고, 오직 아래의 JSON 포맷으로만 응답하세요.

{
  "book_title": "${title}",
  "questions": [
    {
      "question": "유저가 한 번에 읽고 바로 화두를 파악할 수 있는 명료하고 본질적인 핵심 질문 내용",
      "context": "주관적 바람(~좋겠습니다)을 완전히 배제하고, 정중한 관점 대조와 열린 제안(~나눠봅시다, ~어떨까요?)으로 3~4문장을 채운 설명 문장",
      "passage": "질문의 기반이 된 책 구절 원문 (구절이 없을 경우 빈 문자열 \\"\\")",
      "participants": ["★중요: 동일 인물이 여러 코멘트를 남겼더라도 중복을 모두 제거하고 '단 한 번만' 담은 고유한 nickname 리스트"]
    }
  ]
}

[필수 생성 규칙]
${countInstruction}`;

    const prompt = `
[분석 대상 데이터]
책 제목: ${title}
멤버들의 기록:
${recordsString}
`.trim();

    let attempts = 0;
    const maxAttempts = 5;
    let bookSuccess = false;

    while (attempts < maxAttempts) {
      try {
        attempts++;
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
          config: {
            systemInstruction: systemInstruction,
            responseMimeType: 'application/json',
            temperature: 0.7,
          },
        });

        const bookResult = JSON.parse(response.text);
        
        // 데이터 검증: 질문 개수가 부족한지 확인
        if (!bookResult.questions || bookResult.questions.length < minQuestions) {
          throw new Error(`생성된 질문 개수(${bookResult.questions?.length || 0}개)가 최소 요구치(${minQuestions}개)보다 적습니다.`);
        }

        bookResult.book_id = book_id;
        bookResult.cycle_number = cycle_number;
        results.push(bookResult);
        bookSuccess = true;
        break; 
      } catch (error) {
        console.error(`[QuestionService] Attempt ${attempts} failed for "${title}":`, error.message);
        if (attempts >= maxAttempts) {
          // 최대 시도 횟수 초과 시 에러 발생 (부분 생성 방지)
          throw new Error(`"${title}" 도서의 질문을 생성하는 데 실패했습니다. (원인: ${error.message})`);
        } else {
          // 지수 백오프 적용 (2s, 4s, 8s, 16s)
          const delay = Math.pow(2, attempts) * 1000;
          console.log(`[QuestionService] Waiting ${delay/1000}s before retry...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
  }

  return results;
};

module.exports = { generateReviewQuestions };

