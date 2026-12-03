/** Chữ tiếng Việt cho các mã tiếng Anh của engine (g988e). CHỈ để hiển thị; giá trị lưu/chấm giữ nguyên. */
const TABLES = {
  level: { High: 'Cao', Medium: 'Vừa', Low: 'Thấp', HIGH: 'Cao', MEDIUM: 'Vừa', LOW: 'Thấp' },
  wind: { Low: 'Nhẹ', Medium: 'Vừa', High: 'Mạnh', Destructive: 'Rất mạnh', Unknown: 'Chưa rõ' },
  moisture: { Deep: 'Ẩm dày', Shallow: 'Ẩm nông', Unknown: 'Chưa rõ' },
  inversion: { Strong: 'Mạnh', Moderate: 'Vừa', Weak: 'Yếu', None: 'Không có', Unknown: 'Chưa rõ' },
  vrii: { Excellent: 'Rất thuận', Favorable: 'Thuận', Moderate: 'Vừa', Poor: 'Kém' },
  status: {
    STATIC: 'Mây tĩnh', FLOWING: 'Mây trôi', CLEAR: 'Quang mây', FOG: 'Mù sương', DISSIPATING: 'Mây tan sớm',
    FLUCTUATING: 'Mây chập chờn', ROLLING: 'Mây cuộn', RAIN: 'Mưa', UNKNOWN: 'Chưa có dữ liệu',
  },
} as const;

/** Mã lạ thì giữ nguyên (không đoán nghĩa); thiếu thì gạch ngang. */
export function viLabel(table: keyof typeof TABLES, code: string | null | undefined): string {
  if (!code) return '-';
  return (TABLES[table] as Record<string, string>)[code] ?? code;
}
