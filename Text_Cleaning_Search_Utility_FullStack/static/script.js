const input = document.getElementById("inputText");
let originalText = "";
let cleanedText = "";

function setStatus(message) {
  document.getElementById("status").textContent = message;
}

function updateStats(text) {
  document.getElementById("wordCount").textContent = text.trim() ? text.trim().split(/\s+/).length : 0;
  document.getElementById("charCount").textContent = text.length;
  document.getElementById("charNoSpace").textContent = text.replace(/\s/g, "").length;
  document.getElementById("lineCount").textContent = text ? text.split(/\r\n|\r|\n/).length : 0;
}

async function cleanText(action) {
  const text = input.value;
  if (!text.trim()) {
    setStatus("Please enter some text.");
    return;
  }
  originalText = text;
  try {
    const response = await fetch("/api/clean", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({text, action})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not clean text.");
    cleanedText = data.cleaned_text;
    input.value = cleanedText;
    updateStats(cleanedText);
    setStatus("Text cleaned successfully by Python backend.");
  } catch (error) {
    setStatus(error.message);
  }
}

async function searchText() {
  const term = document.getElementById("searchTerm").value.trim();
  const text = input.value;
  const result = document.getElementById("searchResult");
  const box = document.getElementById("highlightedText");
  if (!term) {
    result.textContent = "Please enter a word to search.";
    box.textContent = "";
    return;
  }
  try {
    const response = await fetch("/api/search", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({text, term})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Search failed.");
    result.textContent = `"${term}" found ${data.count} time(s).`;
    box.innerHTML = "";
    if (data.count === 0) {
      box.textContent = "No matching word found.";
      return;
    }
    let last = 0;
    data.positions.forEach(([start, end]) => {
      box.appendChild(document.createTextNode(text.slice(last, start)));
      const mark = document.createElement("mark");
      mark.textContent = text.slice(start, end);
      box.appendChild(mark);
      last = end;
    });
    box.appendChild(document.createTextNode(text.slice(last)));
  } catch (error) {
    result.textContent = error.message;
  }
}

async function saveRecord() {
  const current = input.value;
  if (!current.trim()) {
    setStatus("Enter some text before saving.");
    return;
  }
  if (!cleanedText || cleanedText !== current) {
    originalText = current;
    cleanedText = current;
  }
  try {
    const response = await fetch("/api/records", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({original_text: originalText || current, cleaned_text: current})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not save record.");
    setStatus(data.message);
    loadRecords();
  } catch (error) {
    setStatus(error.message);
  }
}

async function loadRecords() {
  const body = document.getElementById("recordsBody");
  try {
    const response = await fetch("/api/records");
    const records = await response.json();
    body.innerHTML = "";
    if (!records.length) {
      body.innerHTML = '<tr><td colspan="4" class="empty">No saved records yet.</td></tr>';
      return;
    }
    records.forEach(record => {
      const row = document.createElement("tr");
      const date = document.createElement("td");
      date.textContent = record.created_at;
      const preview = document.createElement("td");
      preview.textContent = record.cleaned_text.length > 65 ? record.cleaned_text.slice(0, 65) + "..." : record.cleaned_text;
      const words = document.createElement("td");
      words.textContent = record.word_count;
      const action = document.createElement("td");
      const view = document.createElement("button");
      view.textContent = "View";
      view.className = "small";
      view.onclick = () => viewRecord(record.id);
      const del = document.createElement("button");
      del.textContent = "Delete";
      del.className = "small danger";
      del.onclick = () => deleteRecord(record.id);
      action.append(view, del);
      row.append(date, preview, words, action);
      body.appendChild(row);
    });
  } catch (error) {
    body.innerHTML = '<tr><td colspan="4" class="empty">Could not load records. Is the Python server running?</td></tr>';
  }
}

async function viewRecord(id) {
  const response = await fetch(`/api/records/${id}`);
  const record = await response.json();
  if (!response.ok) {
    setStatus(record.error || "Record not found.");
    return;
  }
  input.value = record.cleaned_text;
  cleanedText = record.cleaned_text;
  originalText = record.original_text;
  updateStats(cleanedText);
  setStatus("Saved record loaded.");
}

async function deleteRecord(id) {
  if (!confirm("Delete this record?")) return;
  await fetch(`/api/records/${id}`, {method: "DELETE"});
  loadRecords();
  setStatus("Record deleted.");
}

async function clearRecords() {
  if (!confirm("Delete all saved records?")) return;
  await fetch("/api/records", {method: "DELETE"});
  loadRecords();
  setStatus("All records deleted.");
}

function loadSample() {
  input.value = "  HELLO!!!   Hello world.  This is a SAMPLE text.  ";
  updateStats(input.value);
  setStatus("Sample text loaded.");
}

function clearText() {
  input.value = "";
  cleanedText = "";
  originalText = "";
  updateStats("");
  document.getElementById("searchResult").textContent = "Search results will appear here.";
  document.getElementById("highlightedText").textContent = "Matching words will be highlighted here.";
  setStatus("Cleared.");
}

input.addEventListener("input", () => updateStats(input.value));
updateStats("");
loadRecords();
