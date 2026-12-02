/**
 * 클라이언트 사이드에서 이미지를 압축하는 유틸리티 함수
 * @param {File} file - 압축할 이미지 파일
 * @param {Object} options - 압축 옵션 (maxWidth, maxHeight, quality)
 * @returns {Promise<File>} - 압축된 이미지 파일
 */
export const compressImage = (file, { maxWidth = 1024, maxHeight = 1024, quality = 0.8 } = {}) => {
  return new Promise((resolve, reject) => {
    // 이미지 파일이 아니면 그대로 반환
    if (!file.type.startsWith('image/')) {
      return resolve(file);
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // 가로 세로 비율 유지하며 리사이징
        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        
        // 이미지 그리기
        ctx.drawImage(img, 0, 0, width, height);

        // Canvas를 Blob으로 변환 후 File 객체 생성
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: 'image/jpeg', // 용량 절감을 위해 jpeg 권장
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              resolve(file); // 실패 시 원본 반환
            }
          },
          'image/jpeg',
          quality
        );
      };
      img.onerror = () => resolve(file); // 에러 시 원본 반환
    };
    reader.onerror = () => resolve(file);
  });
};
