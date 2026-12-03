export interface Topic {
  id: string;
  label: string;
}

/** Một danh sách chủ đề chung, không phân theo nguồn tài liệu. */
export const TOPICS: Topic[] = [
  { id: "personal_info", label: "Thông tin cá nhân" },
  { id: "nationalities", label: "Quốc tịch" },
  { id: "numbers_date_time", label: "Số, ngày, giờ" },
  { id: "meeting_people", label: "Gặp gỡ" },
  { id: "giving_directions", label: "Chỉ đường" },
  { id: "understanding", label: "Hỏi lại, làm rõ" },
  { id: "hotel_restaurant", label: "Khách sạn, nhà hàng" },
  { id: "describing_people", label: "Miêu tả người" },
  { id: "shopping", label: "Mua sắm" },
  { id: "hobbies", label: "Sở thích, thời gian rảnh" },
  { id: "work", label: "Công việc" },
  { id: "travel", label: "Du lịch" },
  { id: "health", label: "Sức khoẻ" },
  { id: "environment", label: "Môi trường" },
  { id: "technology", label: "Công nghệ" },
  { id: "grammar_present_past", label: "Thì hiện tại & quá khứ" },
  { id: "grammar_perfect", label: "Thì hoàn thành" },
  { id: "grammar_future", label: "Thì tương lai" },
  { id: "grammar_modals", label: "Động từ khuyết thiếu" },
  { id: "grammar_if_wish", label: "Câu điều kiện & wish" },
  { id: "grammar_passive", label: "Câu bị động" },
  { id: "grammar_reported", label: "Câu tường thuật" },
  { id: "grammar_questions", label: "Câu hỏi & câu hỏi đuôi" },
  { id: "grammar_ing_to", label: "V-ing & to V" },
  { id: "grammar_articles_nouns", label: "Mạo từ & danh từ" },
  { id: "grammar_pronouns", label: "Đại từ & từ hạn định" },
  { id: "grammar_relative", label: "Mệnh đề quan hệ" },
  { id: "grammar_adj_adv", label: "Tính từ & trạng từ" },
  { id: "grammar_conjunctions", label: "Liên từ" },
  { id: "grammar_prepositions", label: "Giới từ" },
  { id: "grammar_phrasal", label: "Cụm động từ" },
  { id: "grammar_inversion", label: "Đảo ngữ & cấu trúc nâng cao" },
];

export const topicLabel = (id: string) => TOPICS.find((t) => t.id === id)?.label ?? id;
