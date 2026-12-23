# Portfólio de Leandro Gregório

Site pessoal com meus projetos, habilidades e trajetória como desenvolvedor Front-end, Web e Mobile.

**Ver o site:** https://leandrogregorioo.github.io/portfolio/

[![Página inicial do portfólio](docs/preview.jpg)](https://leandrogregorioo.github.io/portfolio/)

## Sobre o projeto

O visual é editorial: fundo escuro, off-white, vinho e laranja queimado, com títulos grandes e condensados. Tudo foi feito com HTML, CSS e JavaScript puros, sem frameworks, bibliotecas ou etapa de build.

## Projetos apresentados

| Projeto | O que é | Link |
|---|---|---|
| ON IN BEACH | Plataforma SaaS para quiosques de praia | [Site](https://www.oninbeach.com.br/) |
| PRAYA | Estudo de caso: previsão de ondas e comunidade de surf | [Repositório](https://github.com/LeandroGregorioo/estudo-de-caso-praya) |
| Santa Efigêninha | Landing page de uma loja de tecnologia | [Site](https://www.staefigeninha.com.br/) |

## Destaques

- **Animações ligadas à rolagem**, com a rolagem nativa do navegador e um único loop de `requestAnimationFrame`.
- **Trilha horizontal de projetos** no desktop, que vira lista vertical no celular e em janelas baixas.
- **Tema que muda por seção**, do escuro ao claro, com cores animadas por `@property`.
- **Layout responsivo**, conferido de 320px a 1920px de largura.
- **Acessibilidade:** navegação por teclado, foco visível e respeito à opção "reduzir movimento" do sistema.
- **Segurança:** uma Content Security Policy só permite arquivos do próprio site e as fontes do Google.

## Tecnologias

HTML5, CSS3 (Grid, Flexbox, container queries) e JavaScript.

## Estrutura

```text
├── index.html          conteúdo da página
├── css/
│   ├── base.css        cores, tipografia, reset e estados de animação
│   ├── components.css  cabeçalho, menu, botões, cursor e faixa
│   └── sections.css    estilos de cada seção
├── js/
│   ├── head.js         prepara a página antes da primeira pintura
│   ├── utils.js        funções auxiliares
│   ├── interactions.js cursor, menu, relógio e equalizador
│   ├── scroll.js       animações de rolagem
│   └── main.js         inicialização
├── img/                imagens do site
└── docs/               imagem deste README
```

## Como rodar

Baixe o repositório e abra o `index.html` no navegador. Se preferir um servidor local:

```bash
git clone https://github.com/LeandroGregorioo/portfolio.git
cd portfolio
python -m http.server 5500
```

Depois, acesse http://localhost:5500.

Se o seu sistema estiver com "reduzir movimento" ativado, o site aparece sem animações. Para vê-las mesmo assim, adicione `?motion=1` ao endereço.

## Contato

- **E-mail:** leandrogregoriomusic@gmail.com
- **LinkedIn:** [in/leandrogregorioo](https://www.linkedin.com/in/leandrogregorioo)
- **GitHub:** [@LeandroGregorioo](https://github.com/LeandroGregorioo)
