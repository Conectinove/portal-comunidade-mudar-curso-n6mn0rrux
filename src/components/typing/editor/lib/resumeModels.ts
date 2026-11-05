// src/components/typing/editor/lib/resumeModels.ts
// Catálogo de modelos de currículo prontos do Editor Avançado v2.0.
// Cada modelo é um HTML rico (estilos inline, pronto para exportar/imprimir)
// com conteúdo de exemplo diferente, em português brasileiro.

export interface ResumeModel {
  id: string
  title: string
  description: string
  accent: string
  html: string
}

/** Modelo clássico — o mesmo que abria por padrão no editor (preservado). */
const CLASSICO: ResumeModel = {
  id: 'res-classico',
  title: 'Currículo Profissional',
  description: 'Clássico em seções numeradas, ideal para vagas formais.',
  accent: '#6d28d9',
  html: `<h1 style="text-align:center; margin:0 0 4px 0;">[SEU NOME COMPLETO]</h1>
<p style="text-align:center; margin:0 0 16px 0;">📧 email@exemplo.com | 📱 (00) 00000-0000 | 📍 Cidade/UF</p>
<hr>
<h2 style="color:#6d28d9; letter-spacing:1px;">OBJETIVO PROFISSIONAL</h2>
<p>[Resuma em 2 a 3 linhas o cargo desejado e o que você oferece à empresa.]</p>
<h2 style="color:#6d28d9; letter-spacing:1px;">EXPERIÊNCIA PROFISSIONAL</h2>
<p><strong>[Empresa] — [Cargo]</strong> | <em>[Período]</em></p>
<ul>
<li>[Responsabilidade ou conquista relevante, com números quando possível]</li>
<li>[Projeto ou resultado que demonstre impacto no negócio]</li>
<li>[Ferramentas e competências aplicadas no dia a dia]</li>
</ul>
<p><strong>[Empresa] — [Cargo]</strong> | <em>[Período]</em></p>
<ul>
<li>[Responsabilidade diária principal do cargo]</li>
<li>[Realização mensurável que valorize o resultado]</li>
</ul>
<h2 style="color:#6d28d9; letter-spacing:1px;">FORMAÇÃO ACADÊMICA</h2>
<p><strong>[Instituição] — [Curso]</strong> | [Ano de conclusão]</p>
<p><strong>[Instituição] — [Curso]</strong> | [Ano de conclusão]</p>
<h2 style="color:#6d28d9; letter-spacing:1px;">HABILIDADES</h2>
<p>Pacote Office • Excel Avançado • Comunicação • Trabalho em equipe</p>`,
}

/** Moderno — cabeçalho colorido em faixa e corpo limpo de uma coluna. */
const MODERNO: ResumeModel = {
  id: 'res-moderno',
  title: 'Currículo Moderno',
  description: 'Cabeçalho em faixa colorida e seções com marcadores arredondados.',
  accent: '#0ea5e9',
  html: `<div style="background:#0ea5e9; color:#ffffff; padding:18px 22px; border-radius:12px; margin-bottom:18px;">
<h1 style="margin:0; color:#ffffff;">[SEU NOME COMPLETO]</h1>
<p style="margin:4px 0 0 0; color:#e0f2fe;">[Cargo ou área de atuação] · 📧 email@exemplo.com · 📱 (00) 00000-0000 · 📍 Cidade/UF</p>
</div>
<h2 style="color:#0369a1; border-bottom:2px solid #7dd3fc; padding-bottom:4px;">RESUMO PROFISSIONAL</h2>
<p>[Em 3 linhas: quem você é, sua experiência principal e o valor que entrega.]</p>
<h2 style="color:#0369a1; border-bottom:2px solid #7dd3fc; padding-bottom:4px;">EXPERIÊNCIA</h2>
<p><strong>[Cargo]</strong> — [Empresa] <em>([mês/ano] – [mês/ano])</em></p>
<ul>
<li>[Resultado com número: "atendi X clientes por dia com nota Y"]</li>
<li>[Projeto ou melhoria que você liderou]</li>
</ul>
<p><strong>[Cargo anterior]</strong> — [Empresa] <em>([mês/ano] – [mês/ano])</em></p>
<ul>
<li>[Principal responsabilidade do dia a dia]</li>
</ul>
<h2 style="color:#0369a1; border-bottom:2px solid #7dd3fc; padding-bottom:4px;">FORMAÇÃO</h2>
<p><strong>[Curso]</strong> — [Instituição], conclusão em [ano]</p>
<h2 style="color:#0369a1; border-bottom:2px solid #7dd3fc; padding-bottom:4px;">COMPETÊNCIAS</h2>
<p>🔵 Pacote Office&nbsp;&nbsp;🔵 Atendimento ao cliente&nbsp;&nbsp;🔵 Organização&nbsp;&nbsp;🔵 Comunicação</p>`,
}

/** Executivo — sóbrio, serifado, indicado para cargos de gestão. */
const EXECUTIVO: ResumeModel = {
  id: 'res-executivo',
  title: 'Currículo Executivo',
  description: 'Sóbrio e serifado, com foco em resultados e liderança.',
  accent: '#374151',
  html: `<p style="text-align:center; font-family:'Times New Roman', Georgia, serif; margin:0;">
<span style="font-size:26px; font-weight:bold; letter-spacing:2px;">[SEU NOME COMPLETO]</span><br>
<span style="font-size:13px; color:#4b5563;">[Cargo/Posição alvo] · email@exemplo.com · (00) 00000-0000 · Cidade/UF</span>
</p>
<hr style="border:none; border-top:3px double #374151; margin:14px 0;">
<p style="font-family:'Times New Roman', Georgia, serif;"><strong style="color:#111827;">PERFIL EXECUTIVO —</strong> [Duas linhas sobre sua trajetória, porte das operações que you liderou e resultados agregados.]</p>
<p style="font-family:'Times New Roman', Georgia, serif;"><strong style="color:#111827;">EXPERIÊNCIA DE LIDERANÇA</strong></p>
<p style="font-family:'Times New Roman', Georgia, serif;"><strong>[Cargo] — [Empresa]</strong> ([ano] – [ano])</p>
<ul style="font-family:'Times New Roman', Georgia, serif;">
<li>Gestão de equipe de [N] pessoas e orçamento de R$ [valor].</li>
<li>[Resultado estratégico: crescimento de X%, redução de Y% em custos.]</li>
</ul>
<p style="font-family:'Times New Roman', Georgia, serif;"><strong>[Cargo anterior] — [Empresa]</strong> ([ano] – [ano])</p>
<ul style="font-family:'Times New Roman', Georgia, serif;">
<li>[Entrega relevante com impacto mensurável.]</li>
</ul>
<p style="font-family:'Times New Roman', Georgia, serif;"><strong style="color:#111827;">FORMAÇÃO COMPLEMENTAR</strong></p>
<p style="font-family:'Times New Roman', Georgia, serif;">MBA [Especialização] — [Instituição] ([ano]) · [Graduação] — [Instituição] ([ano])</p>
<p style="font-family:'Times New Roman', Georgia, serif;"><strong style="color:#111827;">IDIOMAS —</strong> Português (nativo) · Inglês ([nível]) · Espanhol ([nível])</p>`,
}

/** Criativo — visual colorido para áreas de design, marketing e comunicação. */
const CRIATIVO: ResumeModel = {
  id: 'res-criativo',
  title: 'Currículo Criativo',
  description: 'Visual vibrante para design, marketing e comunicação.',
  accent: '#ec4899',
  html: `<h1 style="margin:0; color:#ec4899; font-size:30px;">[SEU NOME] <span style="color:#111827;">✦</span></h1>
<p style="margin:2px 0 10px 0; color:#be185d; font-weight:bold;">[Designer · Marketing · Comunicação — sua área]</p>
<p style="background:#fce7f3; border-left:6px solid #ec4899; padding:10px 14px; border-radius:0 8px 8px 0;">🎨 [Frase de apresentação: o que você cria e para quem.]</p>
<h2 style="color:#ec4899;">✨ DESTAQUES</h2>
<p>🌟 [Projeto ou campanha de destaque — resultado alcançado]<br>🌟 [Ferramentas que domina: Canva, Photoshop, Figma, CapCut…]<br>🌟 [Prêmio, reconhecimento ou número de audiência]</p>
<h2 style="color:#ec4899;">💼 TRAJETÓRIA</h2>
<p><strong>[Cargo]</strong> — [Empresa] <em>([período])</em></p>
<ul>
<li>[O que você criou, produziu ou gerenciou]</li>
</ul>
<p><strong>[Cargo/freelance]</strong> — [Cliente ou projeto] <em>([período])</em></p>
<ul>
<li>[Entrega ou peça produzida]</li>
</ul>
<h2 style="color:#ec4899;">🎓 FORMAÇÃO &amp; CURSOS</h2>
<p>[Curso] — [Instituição] ([ano])<br>[Curso livre] — [Plataforma] ([ano])</p>
<p style="color:#831843;"><strong>Vamos conversar?</strong> 📧 email@exemplo.com · 📱 (00) 00000-0000 · Portfolio: [link]</p>`,
}

/** ATS — simples, sem colunas nem recursos gráficos, para triagem automática. */
const ATS: ResumeModel = {
  id: 'res-ats',
  title: 'Currículo Simples (ATS)',
  description: 'Texto direto, otimizado para triagem automática de vagas.',
  accent: '#16a34a',
  html: `<h1 style="text-align:center; margin:0;">[SEU NOME COMPLETO]</h1>
<p style="text-align:center; margin:0 0 12px 0;">[Cargo desejado]<br>Cidade/UF · Telefone: (00) 00000-0000 · E-mail: email@exemplo.com</p>
<h2 style="color:#166534;">RESUMO</h2>
<p>[Profissional com X anos de experiência em Sua Área. Principais competências: competência 1, competência 2 e competência 3.]</p>
<h2 style="color:#166534;">EXPERIÊNCIA PROFISSIONAL</h2>
<p>[Cargo] | [Empresa] | [cidade] | [mês/ano] a [mês/ano]</p>
<p>- [Responsabilidade 1, com verbo de ação]<br>- [Responsabilidade 2, com resultado]<br>- [Responsabilidade 3]</p>
<p>[Cargo anterior] | [Empresa] | [cidade] | [mês/ano] a [mês/ano]</p>
<p>- [Responsabilidade principal]<br>- [Resultado alcançado]</p>
<h2 style="color:#166534;">ESCOLARIDADE</h2>
<p>[Curso técnico ou graduação] — [Instituição] — conclusão em [ano]</p>
<h2 style="color:#166534;">CURSOS COMPLEMENTARES</h2>
<p>[Curso] — [Instituição] ([carga horária] h)<br>[Curso] — [Instituição] ([carga horária] h)</p>
<h2 style="color:#166534;">INFORMAÇÕES ADICIONAIS</h2>
<p>Disponibilidade: [horário/escala] · CNH: [categoria] · Informática: [nível]</p>`,
}

/** Acadêmico — formato Lattes/simplificado para vagas de pesquisa e docência. */
const ACADEMICO: ResumeModel = {
  id: 'res-academico',
  title: 'Currículo Acadêmico',
  description: 'Formato acadêmico com publicações, pesquisa e docência.',
  accent: '#7c3aed',
  html: `<h1 style="text-align:center; margin:0;">[SEU NOME COMPLETO]</h1>
<p style="text-align:center; margin:0 0 12px 0;">[Titulação: Graduado(a)/Mestre(a)/Doutor(a) em — Área]<br>📧 email@exemplo.com · ORCID: [0000-0000-0000-0000]</p>
<h2 style="color:#7c3aed;">ÁREAS DE ATUAÇÃO</h2>
<p>[Área 1] · [Área 2] · [Área 3]</p>
<h2 style="color:#7c3aed;">FORMAÇÃO ACADÊMICA</h2>
<p><strong>[Doutorado/Mestrado] em [Programa]</strong> — [Universidade], [ano] – [ano].<br><em>[Título da dissertação ou tese.]</em></p>
<p><strong>[Graduação] em [Curso]</strong> — [Universidade], concluído em [ano].</p>
<h2 style="color:#7c3aed;">PRODUÇÃO CIENTÍFICA</h2>
<ul>
<li>[SOBRENOME, Nome]. [Título do artigo]. <em>[Nome do periódico]</em>, v. [x], n. [y], [ano].</li>
<li>[Título do capítulo/trabalho em anais]. In: [Evento], [ano].</li>
</ul>
<h2 style="color:#7c3aed;">DOCÊNCIA E EXTENSÃO</h2>
<p><strong>[Disciplina]</strong> — [Instituição] ([período], [carga horária] h)</p>
<p><strong>[Projeto de extensão]</strong> — [Descrição em uma linha.]</p>
<h2 style="color:#7c3aed;">COMPETÊNCIAS TÉCNICAS</h2>
<p>[Ferramenta/Software] (nível) · [Método/Idioma] (nível)</p>`,
}

/** Ordem exibida no seletor do editor. */
export const RESUME_MODELS: ResumeModel[] = [CLASSICO, MODERNO, EXECUTIVO, CRIATIVO, ATS, ACADEMICO]

export function getResumeModel(id: string | null | undefined): ResumeModel | null {
  if (!id) return null
  return RESUME_MODELS.find((m) => m.id === id) || null
}
