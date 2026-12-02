const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

// 최신 SDK 규격에 맞게 인스턴스 초기화
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/**
 * [수연 완성본] 60분간 진행된 여러 도서의 전체 회고 데이터를 정밀 분석하여
 * 다독다독 서비스 기획 화면 규격에 맞는 JSON 리포트를 생성합니다.
 * @param {Array} sessionQuestions - 1단계에서 새 규격으로 조립된 [{ questionId, bookTitle, cycleNumber, contextText, questionText, sttText }, ...] 배열
 */
const generateFullReviewReport = async (sessionQuestions) => {
  
  // 💡 안전 가드: 들어온 입력 데이터가 없거나 배열이 아니면 에러 방지 처리 및 기본 폴백 리턴
  if (!sessionQuestions || !Array.isArray(sessionQuestions) || sessionQuestions.length === 0) {
    console.error('[Gemini Error] 분석할 sessionQuestions 데이터가 비어있습니다.');
    return {
      keywords: ['독서', '회고', '데이터오류'],
      questions: [
        {
          question_id: '질문1',
          book_title: '정보 없음',
          summary: '분석할 회고 데이터가 정상적으로 전달되지 않았습니다. 녹음 상태와 STT 결과를 확인해 주세요.'
        }
      ]
    };
  }

  // 1. 제미니에게 주입할 60분 통합 데이터를 새 스키마 규격(회차, 맥락, 질문)에 맞춰 완벽히 조립합니다.
  const formattedDataString = sessionQuestions.map(q => `
질문_ID: ${q.questionId}
책_정보: ${q.bookTitle}
회차_정보: ${q.cycleNumber ? q.cycleNumber + '회차' : '정보 없음'}
질문_맥락: ${q.contextText || '제공되지 않음'}
질문_원문: ${q.questionText}
대화_녹취록:
${q.sttText}
======================================================================`
  ).join('\n');

  // 2. AI 스튜디오에서 다듬은 완벽한 제어 프롬프트와 규칙 이식
  const prompt = `
당신은 독서 모임에서 진행된 60분간의 장시간 회고 대화 녹취록(STT 데이터 통합본)을 정밀 분석하는 데이터 분석 전문가이자 북 칼럼니스트입니다.
각 질문 블록에 제공된 [회차_정보], [질문_맥락], [질문_원문]의 연관 관계와 의도를 정확히 파악하고 깊이 이해하여, 매칭된 [대화_녹취록]을 읽어 60분 전체 토론을 관통하는 통합 핵심 키워드 10개와 각 질문의 목적에 맞는 깊이 있는 내용 중심 요약을 도출하여 지정된 JSON 포맷으로 반환하세요.

======================================================================
[60분 전체 회고 대화 데이터 통합본]
${formattedDataString}

======================================================================
다음 [대용량 데이터 분석 규칙]과 [JSON 스키마]를 오직 엄격히 준수하여 JSON 데이터만 반환하세요. 앞뒤에 인사말, 설명 또는 마크다운 백틱(\`\`\`json)을 절대 포함하지 마세요.

[대용량 데이터 분석 규칙]
1. 단순 리액션이나 사담은 제외하고, 책의 주제, 질문의 맥락, 대화의 본질에서 도출된 핵심 논지와 인사이트 위주로 분석하세요.

2. keywords (단어 종결 및 조사 필터링 규칙): 
   - 60분 전체 대화의 핵심 맥락을 관통하는 완성도 높은 키워드 10개를 중요도 순으로 추출하세요.
   - 키워드 단어의 맨 끝이 조사(예: ~이, ~가, ~은, ~는, ~도, ~를, ~에, ~으로 등)로 끝나서는 절대 안 됩니다. (❌)
   - "인간의 상실", "일상의 루틴"처럼 의미를 명확히 전달하는 명사구 형태나 깔끔한 명사 단독 형태만 허용합니다. (⭕)
   - 앱 화면의 키워드 태그로 노출하기 적합하도록, 직관적이고 친숙한 일상적인 단어들을 선택하세요.

3. summary (★'~했다' 종결 어미 및 일상 언어 규칙 - 엄격 준수):
   - 문체 규격: 요약문의 모든 문장은 반드시 "~했다", "~한다", "~ 구조다", "~ 때문이다"와 같은 평서문 체(명확한 단정형 어미)로 끝맺음해야 합니다. "~ 대화이다", "~ 서술이다" 같은 어색한 번역투나 부드러운 에세이 톤(~음이다, ~ 기적이다 등)은 절대 지양하세요. (❌)
   - 요약문은 중학생이나 고등학생도 한 번에 읽고 바로 이해할 수 있을 만큼 쉽고, 명확하며, 직관적인 일상적인 단어들을 사용해 작성하세요.
   - 학술적인 한자어, 지나치게 철학적이거나 추상적인 문어체 표현(예: 영연하다, 거세하다, 내재화, 호명 등)은 절대 사용하지 마세요. (❌)
   - 각 블록의 [질문_맥락]과 [질문_원문]이 던지는 핵심 질문에 대해, 멤버들이 대화를 통해 어떤 결론이나 깨달음을 얻었인지 내용 중심으로 3~5문장 요약을 생성해야 합니다. 인물 나열식 표현("A님은 ~라고 말했다")은 여전히 금지합니다.

[JSON 스키마]
{
  "keywords": ["통합키워드1", "통합키워드2", "통합키워드3", "통합키워드4", "통합키워드5", "통합키워드6", "통합키워드7", "통합키워드8", "통합키워드9", "통합키워드10"],
  "questions": [
    {
      "question_id": "문자열 (제공된 질문_ID와 동일하게 매칭)",
      "book_title": "해당 질문 블록의 책_정보 텍스트 그대로 기입",
      "summary": "내용 중심으로 깊이 있게 통합 요약된 3~5문장의 완성형 텍스트"
    }
  ]
}
`.trim();

  let attempts = 0;
  const maxAttempts = 3;

  while (attempts < maxAttempts) {
    try {
      attempts++;
      console.log(`[Gemini Pro] 다독다독 60분 대용량 회고록 데이터 분석 중... (시도: ${attempts}/${maxAttempts})`);
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: 'application/json',
          temperature: 0.1, 
          responseSchema: {
            type: 'OBJECT',
            properties: {
              keywords: { type: 'ARRAY', items: { type: 'STRING' } },
              questions: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    question_id: { type: 'STRING' },
                    book_title: { type: 'STRING' },
                    summary: { type: 'STRING' }
                  },
                  required: ['question_id', 'book_title', 'summary']
                }
              }
            },
            required: ['keywords', 'questions']
          }
        }
      });

      // 안전한 텍스트 추출 레이어 보강
      let rawText = response.text || '';
      
      if (!rawText && response.candidates?.[0]?.content?.parts?.[0]?.text) {
        rawText = response.candidates[0].content.parts[0].text;
      }
      
      if (!rawText) {
        throw new Error('제미니 API로부터 유효한 텍스트 응답을 받지 못했습니다.');
      }

      // 💡 [에러 원천 방어 완료] 
      // 자바스크립트 엔진 충돌 위험이 있는 특수 기호나 정규식을 싹 빼고 
      // 가장 정석적인 문자열 인덱스 슬라이싱 방식으로만 앞뒤 청소를 안전하게 처리합니다.
      let cleanText = rawText.trim();
      const firstBrace = cleanText.indexOf('{');
      const lastBrace = cleanText.lastIndexOf('}');
      
      if (firstBrace !== -1 && lastBrace !== -1) {
        cleanText = cleanText.substring(firstBrace, lastBrace + 1);
      }

      const aiResult = JSON.parse(cleanText);

      // 데이터 뼈대 정밀 검증
      if (aiResult && aiResult.keywords && Array.isArray(aiResult.keywords) && aiResult.questions && Array.isArray(aiResult.questions)) {
        console.log('[Gemini Pro] 고품질 회고 분석 및 규칙 맞춤형 JSON 구조 추출 성공!');
        return aiResult; 
      } else {
        throw new Error('제미니 응답의 필수 스키마 구조가 일부분 유실되었습니다.');
      }

    } catch (error) {
      console.error(`[Gemini Pro] Attempt ${attempts} failed:`, error.message);
      if (attempts >= maxAttempts) {
        console.warn('[Gemini Pro Fallback] 모든 재시도가 실패하여 안전 폴백 데이터를 구동합니다.');
        return {
          keywords: ['독서', '회고', '다독다독'],
          questions: sessionQuestions.map((sq, index) => ({
            question_id: sq.questionId || `질문${index + 1}`,
            book_title: sq.bookTitle || '지정 도서',
            summary: '회고 대화의 분량이 많아 현재 요약 리포트를 일시적으로 생성하지 못했습니다. 잠시 후 새로고침하여 다시 실행해 주세요.'
          }))
        };
      }
      const delay = 2000 * attempts;
      console.log(`[Gemini Pro] Waiting ${delay/1000}s before retry...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
};

module.exports = { generateFullReviewReport };