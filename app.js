const API_BASE = "https://estacionamento-vercel-pearl.vercel.app";

document.addEventListener('DOMContentLoaded', () => {
  // --- helpers para seleção ---
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // MENU
  const menuBtn = $('#menu-btn');
  const menuContent = $('#menu-content');
  if (menuBtn && menuContent) {
    menuBtn.addEventListener('click', () => {
      menuContent.style.display =
        menuContent.style.display === 'block' ? 'none' : 'block';
    });
  }

  // MODAL
  const modal = $('#modal');
  const modalContent = modal ? modal.querySelector('.modal-content') : null;

  function abrirModal(html) {
    if (!modal || !modalContent) return;
    modalContent.innerHTML = html;
    modal.style.display = 'flex';

    const fechar = modalContent.querySelector('.fechar');
    if (fechar) fechar.addEventListener('click', () => (modal.style.display = 'none'));
  }

  if (modal) {
    modal.addEventListener('click', (ev) => {
      if (ev.target === modal) modal.style.display = 'none';
    });
  }

  // --- FORM VEÍCULO ---
  const btnNovoVeiculo = $('#novoVeiculo');
  if (btnNovoVeiculo) btnNovoVeiculo.addEventListener('click', () => abrirFormVeiculo());

  function abrirFormVeiculo(veiculo = null) {
    abrirModal(`
      <button class="fechar">X</button>
      <h3>${veiculo ? 'Editar' : 'Cadastrar'} Veículo</h3>
      <input id="placa" placeholder="Placa" maxlength="7" value="${
        veiculo ? veiculo.placa : ''
      }" ${veiculo ? 'readonly' : ''}><br>
      <select id="tipo">
        <option value="">Tipo</option>
        <option value="CARRO">Carro</option>
        <option value="MOTO">Moto</option>
        <option value="VAN">Van</option>
        <option value="CAMINHAO">Caminhão</option>
        <option value="ONIBUS">Ônibus</option>
      </select><br>
      <input id="proprietario" placeholder="Proprietário" value="${
        veiculo ? veiculo.proprietario || '' : ''
      }"><br>
      <input id="modelo" placeholder="Modelo" value="${
        veiculo ? veiculo.modelo || '' : ''
      }"><br>
      <input id="marca" placeholder="Marca" value="${
        veiculo ? veiculo.marca || '' : ''
      }"><br>
      <input id="cor" placeholder="Cor" value="${
        veiculo ? veiculo.cor || '' : ''
      }"><br>
      <input id="ano" placeholder="Ano" type="number" value="${
        veiculo && veiculo.ano ? veiculo.ano : ''
      }"><br>
      <input id="telefone" placeholder="Telefone" value="${
        veiculo ? veiculo.telefone || '' : ''
      }"><br>
      <div style="margin-top:10px">
        <button id="salvarVeiculo">${veiculo ? 'Atualizar' : 'Salvar'}</button>
      </div>
    `);

    if (veiculo) $('#tipo', modalContent).value = veiculo.tipo || '';

    $('#salvarVeiculo', modalContent).addEventListener('click', async () => {
      const placa = $('#placa', modalContent).value.trim();
      const tipo = $('#tipo', modalContent).value;
      const proprietario = $('#proprietario', modalContent).value.trim();
      const modelo = $('#modelo', modalContent).value.trim();
      const marca = $('#marca', modalContent).value.trim();
      const cor = $('#cor', modalContent).value.trim();
      const ano = $('#ano', modalContent).value;
      const telefone = $('#telefone', modalContent).value.trim();

      if (!placa || !tipo || !proprietario || !modelo || !marca || !telefone) {
        return alert('Preencha todos os campos obrigatórios!');
      }

      try {
        const method = veiculo ? 'PATCH' : 'POST';
        const url = veiculo
          ? `${API_BASE}/veiculos/${encodeURIComponent(placa)}`
          : `${API_BASE}/veiculos`;

        const payload = {
          placa,
          tipo,
          proprietario,
          modelo,
          marca,
          cor: cor || null,
          ano: ano ? Number(ano) : null,
          telefone,
        };

        const res = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!res.ok) throw new Error(await res.text());

        alert(veiculo ? 'Veículo atualizado!' : 'Veículo cadastrado!');
        modal.style.display = 'none';
        carregarVeiculos();
      } catch (err) {
        alert('Erro: ' + (err.message || err));
      }
    });
  }

  // --- CARREGAR VEÍCULOS ---
  async function carregarVeiculos() {
    let container = $('#veiculos-list');
    if (!container) {
      const wrapper = document.createElement('section');
      wrapper.innerHTML = `<h2>Veículos</h2><div id="veiculos-list"></div>`;
      document.querySelector('main').prepend(wrapper);
      container = $('#veiculos-list');
    }
    container.innerHTML = 'Carregando...';

    try {
      const res = await fetch(`${API_BASE}/veiculos`);
      if (!res.ok) throw new Error(await res.text());
      const veiculos = await res.json();

      if (!veiculos.length) {
        container.innerHTML = 'Nenhum veículo cadastrado.';
        return;
      }

      container.innerHTML = '';
      veiculos.forEach((v) => {
        const card = document.createElement('div');
        card.className = 'estadia-card';
        card.innerHTML = `
          <strong>${v.placa}</strong> - ${v.modelo} (${v.tipo})<br>
          Proprietário: ${v.proprietario}<br>
          Marca: ${v.marca}<br>
          Cor: ${v.cor || '-'}<br>
          Ano: ${v.ano || '-'}<br>
          Telefone: ${v.telefone}<br>
          <button class="editarVeiculo" data-placa="${v.placa}">Editar</button>
        `;
        container.appendChild(card);
      });

      $$('.editarVeiculo', container).forEach((btn) => {
        btn.addEventListener('click', async () => {
          const placa = btn.dataset.placa;
          const res = await fetch(`${API_BASE}/veiculos/${encodeURIComponent(placa)}`);
          if (!res.ok) return alert('Erro ao buscar veículo');
          abrirFormVeiculo(await res.json());
        });
      });
    } catch (err) {
      container.innerHTML = 'Erro: ' + (err.message || err);
    }
  }

  // --- NOVA ESTADIA ---
  const btnNovaEst = $('#novaEstadia') || $('#add-btn');
  if (btnNovaEst) {
    btnNovaEst.addEventListener('click', async () => {
      let veiculos = [];
      try {
        const r = await fetch(`${API_BASE}/veiculos`);
        if (r.ok) veiculos = await r.json();
      } catch {}

      abrirModal(`
        <button class="fechar">X</button>
        <h3>Nova Estadia</h3>
        <select id="veiculoPlaca">
          <option value="">Selecione o veículo</option>
          ${veiculos.map(v => `<option value="${v.placa}">${v.placa} - ${v.modelo}</option>`).join('')}
        </select><br>
        <label>Ou digite a placa:</label>
        <input id="placaManual" placeholder="AAA0000"><br>
        <label>Valor por hora (R$):</label>
        <input id="valorHora" type="number" min="1"><br>
        <button id="salvarEstadia">Salvar</button>
      `);

      $('#salvarEstadia', modalContent).addEventListener('click', async () => {
        const placa = $('#veiculoPlaca', modalContent).value || $('#placaManual', modalContent).value.trim();
        const valorHora = Number($('#valorHora', modalContent).value);

        if (!placa || !valorHora) return alert('Preencha placa e valor hora!');

        try {
          const res = await fetch(`${API_BASE}/estadias`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ placa, valorHora }),
          });
          if (!res.ok) throw new Error(await res.text());

          alert('Estadia cadastrada!');
          modal.style.display = 'none';
          carregarEstadias();
        } catch (err) {
          alert('Erro: ' + (err.message || err));
        }
      });
    });
  }

  // --- CARREGAR ESTADIAS ---
  const lista = $('#estadias-list');
  async function carregarEstadias() {
    if (!lista) return;
    lista.innerHTML = 'Carregando...';

    try {
      const res = await fetch(`${API_BASE}/estadias`);
      if (!res.ok) throw new Error(await res.text());
      const dados = await res.json();

      if (!dados.length) {
        lista.innerHTML = 'Nenhuma estadia registrada.';
        return;
      }

      lista.innerHTML = '';
      dados.forEach((e) => {
        const entrada = e.entrada ? new Date(e.entrada).toLocaleString() : '-';
        const saida = e.saida ? new Date(e.saida).toLocaleString() : 'Em aberto';
        const valorHora = e.valorHora || 0;
        const total = e.total || 0;

        const card = document.createElement('div');
        card.className = 'estadia-card';
        card.innerHTML = `
          <strong>${e.placa}</strong><br>
          Entrada: ${entrada}<br>
          Saída: ${saida}<br>
          Valor Hora: R$ ${valorHora.toFixed(2)}<br>
          <strong>Total: R$ ${total.toFixed(2)}</strong>
        `;
        lista.appendChild(card);
      });
    } catch (err) {
      lista.innerHTML = 'Erro: ' + (err.message || err);
    }
  }

  // --- INICIALIZA ---
  carregarEstadias();
  carregarVeiculos();
});
