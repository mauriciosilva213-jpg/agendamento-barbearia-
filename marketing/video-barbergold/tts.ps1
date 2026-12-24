param([Parameter(Mandatory = $true)][string]$Json)

Add-Type -AssemblyName System.Speech
$itens = Get-Content -LiteralPath $Json -Raw -Encoding UTF8 | ConvertFrom-Json
$sintetizador = New-Object System.Speech.Synthesis.SpeechSynthesizer
$sintetizador.SelectVoice('Microsoft Maria Desktop')
$sintetizador.Rate = 0
foreach ($item in $itens) {
    $sintetizador.SetOutputToWaveFile($item.saida)
    $sintetizador.Speak($item.texto)
    $sintetizador.SetOutputToNull()
}
$sintetizador.Dispose()
