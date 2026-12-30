// Turkce buyuk/kucuk harf tuzagi: duz toLowerCase 'İ' harfini bozuyor, 'tr'
// yerellestirmesi ise 'I' harfini 'ı' yapiyor ("Identity" aranirken "identity"
// bulunamiyordu). Once 'tr' ile kucultup sonra 'ı'lari 'i'ye esitliyoruz.
function normalize(value: string) {
  return value.toLocaleLowerCase('tr').replaceAll('ı', 'i')
}

// Aranan metin verilen alanlardan herhangi birinde geciyor mu?
export function matchesSearch(search: string, fields: (string | null | undefined)[]) {
  const needle = normalize(search.trim())
  return needle === '' || fields.some((field) => normalize(field ?? '').includes(needle))
}
