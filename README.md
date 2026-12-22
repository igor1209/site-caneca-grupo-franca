<div align="center">

<a href="https://igor1209.github.io/site-caneca-grupo-franca/"><img src=".github/readme/rolagem.gif" alt="Rolagem do site: a caneca 3D gira, solta a base de cortiça e se abre em corte" width="100%"></a>

# Caneca França

**Página de produto com uma caneca 3D que gira, se desmonta e se abre conforme a página rola.**

[![Site no ar](https://img.shields.io/badge/site-no_ar-0b0b0b?style=flat-square)](https://igor1209.github.io/site-caneca-grupo-franca/)
![Three.js](https://img.shields.io/badge/Three.js-0.170-0b0b0b?style=flat-square&logo=threedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-sem_framework-0b0b0b?style=flat-square&logo=javascript&logoColor=white)

### [Abrir o site →](https://igor1209.github.io/site-caneca-grupo-franca/)

</div>

## A ideia

Cerâmica preta fosca, base de cortiça natural e o nome do Grupo França em branco. A página apresenta a caneca do jeito que se mostra um objeto na mão: **gira, vira, desmonta e olha por dentro**.

Cada parte da rolagem revela um detalhe, até chegar ao preço e à reserva pelo WhatsApp.

<table>
  <tr>
    <td width="50%"><img src=".github/readme/graos.jpg" alt="A caneca cercada por grãos de café em movimento"><br><b>Apresentação</b>: grãos de café em volta da caneca</td>
    <td width="50%"><img src=".github/readme/base.jpg" alt="A base de cortiça separada da cerâmica"><br><b>Base</b>: a cortiça se solta da cerâmica</td>
  </tr>
  <tr>
    <td><img src=".github/readme/corte.jpg" alt="A caneca em corte, com o café, a cerâmica e a cortiça à mostra"><br><b>Corte</b>: cerâmica, cortiça e café por dentro</td>
    <td><img src=".github/readme/preco.jpg" alt="Seção de preços, com uma caneca e um par de canecas"><br><b>Preço</b>: uma caneca ou o par</td>
  </tr>
</table>

## No celular

O layout e os movimentos têm uma versão própria para telas pequenas, com a caneca sempre no espaço livre entre os textos.

<div align="center">
  <img src=".github/readme/celular.png" alt="Quatro telas do site no celular: início, apresentação, corte e preço" width="100%">
</div>

## Por dentro

- **Caneca feita em código:** a geometria é gerada com Three.js, sem arquivo de modelo 3D para baixar.
- **Café que reage:** o líquido balança com o giro da caneca, e o vapor é desenhado por um shader próprio.
- **Interação:** a luz acompanha o mouse, e a caneca pode ser girada com um arraste.
- **Desempenho:** se o aparelho não acompanha, o site reduz a resolução do 3D para manter o movimento fluido.
- **Reserva direta:** cada botão abre o WhatsApp com o pedido já escrito.

## Tecnologias

| Parte | Uso |
| --- | --- |
| HTML, CSS e JavaScript | Página única, sem framework e sem etapa de build |
| [Three.js](https://threejs.org) 0.170 | Modelo, luz, sombras e materiais da caneca |
| [Lenis](https://github.com/darkroomengineering/lenis) 1.3 | Rolagem suave |
| [Hanken Grotesk](https://fonts.google.com/specimen/Hanken+Grotesk) | Tipografia |
| GitHub Pages | Hospedagem |

## Rodar no computador

Não há nada para instalar além do Python, usado só como servidor local. É preciso internet, porque as bibliotecas e a fonte vêm de CDN.

```bash
git clone https://github.com/igor1209/site-caneca-grupo-franca.git
cd site-caneca-grupo-franca
python3 -m http.server 8000
```

Depois, abra `http://localhost:8000`.

## Estrutura

```
index.html    conteúdo e seções
style.css     layout, cores e tipografia
main.js       cena, luz e movimentos da página
mug.js        modelo 3D da caneca e dos grãos
assets/       logotipo
```

Cada envio para a branch `main` atualiza o site publicado.

---

<div align="center">

Veja também o [site do Grupo França](https://github.com/igor1209/site-grupo-franca)

Desenvolvido por [Igor França](https://github.com/igor1209) · © 2026 Grupo França

</div>
