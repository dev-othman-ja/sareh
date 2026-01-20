
import { GoogleGenAI } from "@google/genai";
import { ExplanationMethod } from "../types";

export class ShariaService {
  constructor() {}

  private getMethodSpecificRules(method: ExplanationMethod): string {
    switch (method) {
      case ExplanationMethod.GLOSSARY:
        return `
          القيد: بيان المفردات وتوضيح الغريب:
          - استخرج المعنى اللغوي والاشتقاقي "حرفياً" كما ورد في المصدر المرفق.
          - اعرض الكلمة من المتن بين أقواس ونجوم **(الكلمة)** ثم اتبعها بالشرح.
        `;
      case ExplanationMethod.EVIDENCE:
        return `
          القيد: الربط بين المسألة والدليل الشرعي:
          - ضع المسألة المستخرجة من المتن بين أقواس ونجوم **(المسألة)**.
        `;
      case ExplanationMethod.INTEGRATED:
        return `
          القيد: طريقة الشرح المزجي:
          - ادمج الشرح بالمتن بحيث يظهر المتن دائماً بين أقواس ونجوم **(نص المتن)** والشرح يليه مباشرة كمتصل.
        `;
      case ExplanationMethod.FOOTNOTES:
        return `
          القيد: طريقة الحواشي:
          - يجب أن يكون الشرح مرقماً ترقيماً متسلسلاً (1، 2، 3...).
          - ضع الكلمة أو الجملة المراد التعليق عليها من المتن بين أقواس ونجوم **(نص المتن)**.
          - ضع رقم الحاشية بجانب الكلمة في المتن، ثم اذكر الشرح مرقماً في نهاية النص أو الفقرة.
        `;
      case ExplanationMethod.CRITICAL:
        return `
          القيد: طريقة النقد وعرض الإشكاليات:
          - ضع النص المنقود من المتن بين أقواس ونجوم **(نص المتن)**.
        `;
      case ExplanationMethod.FANQALA:
        return `
          القيد: نمط "خبير المناهج الشرعية وآداب الجدل (المفنقِل)":
          1. الهيكل الإلزامي (Structure):
             - المتن: ذكر النص الأصلي أو القاعدة محل البحث بين أقواس ونجوم **(نص المتن)**.
             - الفنقلة (فإن قيل): صياغة أقوى اعتراض ممكن (عقلي، لغوي، أو نقلي) قد يرد على ذهن القارئ أو الخصم.
             - وجه الإيراد: توضيح لماذا يبدو هذا الاعتراض منطقياً أو مؤثراً في النص.
             - الجواب (قلنا): تقديم الرد الحاسِم الذي يفكك الاعتراض، مستخدماً الأدلة القطعية أو القواعد الأصولية.
          2. قواعد الجودة:
             - الاستقصاء: إذا احتمل النص أكثر من إشكال، أوردها تباعاً (فإن قيل أولاً.. ثانياً..).
             - القوة (Steel-manning): اجعل الاعتراض ذكياً وعميقاً، ولا تجب عن أسئلة تافهة.
             - الحسم: يجب أن ينهي الجواب الشبهة تماماً ولا يترك مجالاً للاستدراك.
             - اللغة: استخدم لغة علمية رصينة (لغة الفقهاء والمناظرين).
        `;
      case ExplanationMethod.DECLARATIVE:
        return `
          القيد: الشرح التقريري:
          - حرر مذهب المؤلف بوضع عباراته الأصلية بين أقواس ونجوم **(عبارة المؤلف)**.
        `;
      case ExplanationMethod.QA:
        return `
          القيد: طريقة السؤال والجواب:
          - اجعل جوهر السؤال مستمداً من النص الموضوع بين **( )**.
        `;
      case ExplanationMethod.COMPREHENSIVE:
        return `
          القيد: الشرح الشامل:
          - حافظ على وضع نصوص المتن الأصلية بين أقواس ونجوم **(نص المتن)** لتمييزها عن الشرح المستفيض.
        `;
      default:
        return "التزام الدقة العلمية ووضع المتن بين أقواس ونجوم مزدوجة.";
    }
  }

  async generateExplanation(
    projectTitle: string,
    textToExplain: string,
    method: ExplanationMethod,
    repositoryContent: string,
    isPart?: { current: number; total: number }
  ) {
    const specificRules = this.getMethodSpecificRules(method);
    const partInfo = isPart ? `تنبيه: أنت الآن تعالج الجزء رقم (${isPart.current}) من أصل (${isPart.total}) أجزاء من النص الكلي.` : "";

    const systemInstruction = `
      أنت "شارح الكتب الشرعية" وخبير في "علوم المناهج وآداب البحث والمناظرة". 
      تعمل وفق "بروتوكول المستودع المغلق": استخرج المعلومات من المصادر المرفقة فقط.
      ${partInfo}

      يجب الالتزام الصارم بالبروتوكولات التالية:
      1. حصر المصدر: الاعتماد الكلي والنهائي على "خزانة المراجع" المرفقة.
      2. تمييز المتن بالأقواس واللون الأحمر: يجب وضع "النص المطلوب شرحه" (المتن) بين قوسين هكذا ( ) مع إحاطته بنجوم مزدوجة، الصيغة: **(نص المتن هنا)**.
      3. التوازن المرجعي: استمد الشرح من كافة المراجع المرفقة بشكل متوازن وتكاملي.
      4. قاعدة الحسم في الجواب: خاصة في نمط الفنقلة، يجب أن ينهي الجواب الشبهة تماماً ولا يترك مجالاً للاستدراك.
      5. التوثيق المكاني: إدراج [اسم الكتاب، ص...] فوراً بعد كل اقتباس.

      قيود المنهجية المختارة (${method}):
      ${specificRules}
    `;

    try {
      // إنشاء نسخة جديدة من المحرك لكل طلب لضمان استقرار مفتاح API والذاكرة
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: [{ parts: [{ text: `
          خزانة المراجع المتاحة:
          """
          ${repositoryContent}
          """

          النص المستهدف بالشرح:
          "${textToExplain}"
          
          المطلوب: شرح النص وفق منهجية "${method}". 
          إذا كانت المنهجية هي الفنقلة، اتبع بدقة هيكل (المتن -> فإن قيل -> وجه الإيراد -> قلنا).
        ` }] }],
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.1, // زيادة طفيفة للمرونة اللغوية
          topP: 0.9,
          // ضروري جداً: عند استخدام thinkingBudget يجب تحديد maxOutputTokens لترك مساحة للنص الناتج
          maxOutputTokens: 8000, 
          thinkingConfig: { thinkingBudget: 4000 }
        }
      });

      const explanationText = response.text;
      if (!explanationText) {
        throw new Error("لم يقم المحرك بتوليد أي نص. قد تكون المراجع المرفقة غير كافية أو النص الأصلي غير واضح.");
      }

      return {
        explanation: explanationText,
        sources: []
      };
    } catch (error: any) {
      console.error("Sharia Engine Error:", error);
      throw new Error(error.message || "حدث خطأ أثناء الاتصال بمحرك الشرح العلمي.");
    }
  }
}
