// Supabase 프로젝트 연결 정보.
// publishable key는 브라우저에 공개되도록 설계된 키라 여기 둬도 된다 — 데이터 보호는 RLS(supabase/schema.sql)가 담당.
// 반대로 secret key(sb_secret_...)나 DB 비밀번호(postgresql://...)는 절대 이 파일이나 프론트엔드에 넣지 말 것.
window.SAJU_CONFIG = {
  SUPABASE_URL: "https://sginnqrcyainpkmvqzcq.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_wbhBGrz35dG8d5SrvgYH8Q_ji32Gkcq",
};
