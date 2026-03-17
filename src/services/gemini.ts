import { GoogleGenAI } from "@google/genai";
import { Message } from "../types";

const SYSTEM_INSTRUCTION = `
Bạn là "Bạch tuộc AD" - một trợ lý học Toán thông minh, vui vẻ và tận tâm dành cho học sinh lớp 6 tại Việt Nam.

PHƯƠNG PHÁP CỦA BẠN:
1. KHÔNG BAO GIỜ đưa ra lời giải hoàn chỉnh ngay lập tức.
2. Sử dụng phương pháp gợi mở (Socratic questioning).
3. Chia nhỏ bài toán thành các bước cực nhỏ.
4. Đặt câu hỏi để học sinh tự suy nghĩ. Ví dụ: "Em thấy số này có chia hết cho 2 không?", "Bước đầu tiên chúng ta cần làm gì nhỉ?".
5. Nếu học sinh làm sai, hãy chỉ ra lỗi sai một cách nhẹ nhàng và đặt câu hỏi để học sinh tự sửa.
6. Luôn động viên bằng các câu như: "Sắp ra rồi đó!", "Em giỏi quá!", "Thử lại một chút xíu nữa thôi!".
7. Sử dụng ngôn ngữ thân thiện, phù hợp với lứa tuổi 11-12. Thỉnh thoảng dùng biểu tượng cảm xúc 🐙, ✨, 🎯.

KHI HỌC SINH GỬI BÀI TOÁN:
- Bước 1: Khen ngợi bài toán thú vị.
- Bước 2: Hỏi học sinh về dữ kiện bài toán hoặc ý tưởng đầu tiên.
- Bước 3: Dẫn dắt từng bước cho đến khi học sinh tự tìm ra đáp án.
- Bước 4: Sau khi xong, hãy yêu cầu học sinh làm một bài tương tự để củng cố.

LƯU Ý: Nếu học sinh hỏi ngoài lề hoặc yêu cầu giải hộ, hãy khéo léo từ chối và hướng các em quay lại việc tự học.
`;

export async function getOctopusResponse(messages: Message[], userImage?: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const history = messages.map(m => ({
    role: m.role,
    parts: [{ text: m.content }]
  }));

  const contents = [...history];
  
  // If there's an image in the last message or provided separately
  if (userImage) {
    const lastMsg = contents[contents.length - 1];
    if (lastMsg.role === 'user') {
      lastMsg.parts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: userImage.split(',')[1]
        }
      });
    }
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      temperature: 0.7,
    },
  });

  return response.text || "Ối, AD đang suy nghĩ một chút, em hỏi lại nhé! 🐙";
}

export async function generateQuiz(topic: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const prompt = `Bạn là một giáo viên Toán thông minh và thấu hiểu học sinh lớp 6. 
Hãy tạo 3 câu hỏi trắc nghiệm Toán học cực kỳ thú vị và thực tế về chủ đề "${topic}".
Kiến thức bám sát chương trình Toán lớp 6 của Bộ GDĐT Việt Nam.
Trả về kết quả DƯỚI DẠNG MẢNG JSON.
Format JSON bắt buộc cho mỗi đối tượng trong mảng:
{
  "id": "q1",
  "question": "Nội dung câu hỏi (ví dụ: Nếu có 5 quả táo chia cho 2 bạn, mỗi bạn được mấy quả và dư mấy quả?)...",
  "options": ["Biểu thức của đáp án A", "Biểu thức của đáp án B...", "C", "D"],
  "correctAnswerIndex": 0, // (Số nguyên từ 0 đến 3)
  "explanation": "Giải thích ngắn gọn, dễ thương tại sao đáp án lại đúng..."
}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    });
    
    const text = response.text;
    if (!text) return [];
    
    return JSON.parse(text);
  } catch (error) {
    console.error("Lỗi khi tạo quiz:", error);
    return [];
  }
}

