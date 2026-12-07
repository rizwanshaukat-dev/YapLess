// Shared header/tile menu for the CUI-style mock pages (fictional branding).
document.getElementById('header').innerHTML = `
  <div class="brand"><div class="seal">NU</div>
    <div class="name">NORTHFIELD UNIVERSITY<small>MOCK CAMPUS</small></div></div>
  <nav class="tiles">
    <a class="tile" href="#" id="tileDashboard"><span class="ico">🏠</span>Dashboard</a>
    <a class="tile" href="#"><span class="ico">🪪</span>Registration Card</a>
    <a class="tile" href="#"><span class="ico">📚</span>Course Registration</a>
    <a class="tile" href="#"><span class="ico">🚌</span>Bus Route Registration</a>
    <a class="tile" href="#"><span class="ico">💳</span>Fees</a>
    <a class="tile" href="#"><span class="ico">📄</span>Result Card</a>
    <a class="tile" href="#"><span class="ico">👤</span>Profile</a>
    <a class="tile active" href="survey.html" id="tileSurvey"><span class="ico">📝</span>Survey</a>
    <a class="tile" href="#"><span class="ico">✅</span>Clearance</a>
    <a class="tile" href="#"><span class="ico">🆘</span>SoS</a>
    <a class="tile" href="#" id="tileLogout"><span class="ico">⏻</span>Logout</a>
  </nav>`;
