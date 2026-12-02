# dadok (다독다독)

<img src="image/readme_main.jpg" width="700" style="border-radius: 4px;" />

---
## 📌 핵심 기능

> ### 🔐 인증 및 회원 관리
> * **소셜 로그인 / 회원가입 구현**: Google, Kakao 간편 로그인 및 회원가입 지원
> * **JWT 기반 보안 인증**: Access Token 기반 API 권한 제어 및 로그인 세션 유지
> * **개인화 정보 구축**: 마이페이지 소셜 계정 연동 시각화 및 약관 동의 등 가입 절차

> ### 📚 도서 및 독서 기록 관리
> * **도서 검색 및 등록**: 알라딘 API 연동 및 자체 Custom Ranking 알고리즘 기반 실시간 매칭
> * **OCR 바코드 인식**: Naver Clova OCR API를 통한 바코드 사진에서 ISBN 자동 추출 및 도서 매칭
> * **독서 기록**: 도서별 발췌 구절 및 코멘트 작성 (타인 조회 제한 및 수정/삭제 권한 제어)

> ### 💬 AI 기반 실시간 음성 회고 (교환 독서)
> * **Gemini AI 질문 생성**: 모임원들의 독서 기록 데이터를 분석해 6가지 토론용 맞춤 질문 자동 추출
> * **VITO STT 음성 변환**: 음성 답변 녹음 파일(.webm)을 VITO API로 텍스트로 실시간 변환
> * **서버 동시성 방지**: STT 완료 대기 백엔드 폴링 큐 가드 및 중복 생성 방지 **락(Lock)** 구현

> ### 🤖 AI 독서 요약 리포트 (회고록)
> * **토론 요약 및 키워드**: 대화 텍스트 분석을 통한 3~5문장 평서문 요약 및 10개 핵심 키워드 자동 태깅
> * **부실 답변 자동 필터링**: 무발화 또는 내용 부실(공백 제외 8자 미만) 답변을 리포트 영역에서 자동 제외

> ### 🏠 모임 설정 및 회원 관리
> * **초대코드 모임 가입**: 5자리 난수 코드를 활용한 간편 가입 (1명 생존 시 대기 화면으로 롤백)
> * **권한 관리 및 탈퇴**: 모임장의 설정 수정/방 삭제 권한 및 일반 멤버의 읽기전용 조회/탈퇴 기능

---

## ⚙ 기술 스택

### FrontEnd
<img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" /> <img src="https://img.shields.io/badge/React_Router-CA4245?style=for-the-badge&logo=react-router&logoColor=white" /> <img src="https://img.shields.io/badge/Axios-5A29E4?style=for-the-badge&logo=axios&logoColor=white" /> <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" /> <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" /> <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" />

### BackEnd & DataBase
<img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white" /> <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white" /> <img src="https://img.shields.io/badge/JWT-black?style=for-the-badge&logo=JSON%20web%20tokens&logoColor=54B7E5" /> <img src="https://img.shields.io/badge/MySQL-00758F?style=for-the-badge&logo=mysql&logoColor=white" />

### External APIs
<img src="https://img.shields.io/badge/Google_Gemini-8E75C2?style=for-the-badge&logo=googlegemini&logoColor=white" /> <img src="https://img.shields.io/badge/NAVER_CLOVA_OCR-03C75A?style=for-the-badge&logo=naver&logoColor=white" /> <img src="https://img.shields.io/badge/VITO_STT_API-0052CC?style=for-the-badge" /> <img src="https://img.shields.io/badge/Aladin_Book_API-EC2227?style=for-the-badge" /> <img src="https://img.shields.io/badge/Google_OAuth-4285F4?style=for-the-badge&logo=google&logoColor=white" /> <img src="https://img.shields.io/badge/Kakao_OAuth-FFCD00?style=for-the-badge&logo=kakaotalk&logoColor=black" />



---

## 🧚 프로젝트 팀원
<div align="center">
<table>
<tr>
<td align="center" style="width: 150px; padding: 10px;">
<img src="https://github.com/yooooon03.png" width="150" style="border-radius: 4px;" /><br/>
<span style="font-size: 13px;"><b>권지윤</b></span>
</td>
<td align="center" style="width: 150px; padding: 10px;">
<img src="https://github.com/4tndus.png" width="150" style="border-radius: 4px;" /><br/>
<span style="font-size: 13px;"><b>김수연</b></span>
</td>
<td align="center" style="width: 150px; padding: 10px;">
<img src="https://github.com/Gyeongeunmin.png" width="150" style="border-radius: 4px;" /><br/>
<span style="font-size: 13px;"><b>민경은</b></span>
</td>
<td align="center" style="width: 150px; padding: 10px;">
<img src="https://github.com/shasyasya.png" width="150" style="border-radius: 4px;" /><br/>
<span style="font-size: 13px;"><b>박수현</b></span>
</td>
</tr>
</table>
</div>

---

## 🧺 ETC.

### ERD 구조
<img src="./image/readme_erd.png" width="700" style="border-radius: 4px;" />

- 데이터베이스의 세부 테이블 명세 및 기초 구조는 db/dadok_db.sql 파일을 참고해 주세요.
