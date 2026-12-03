# Run with Windows PowerShell. Produces the Mandarin clips for original YCT practice prompts.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Media.SpeechSynthesis.SpeechSynthesizer,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime] | Out-Null
[Windows.Media.SpeechSynthesis.SpeechSynthesisStream,Windows.Media.SpeechSynthesis,ContentType=WindowsRuntime] | Out-Null
[Windows.Storage.Streams.DataReader,Windows.Storage.Streams,ContentType=WindowsRuntime] | Out-Null
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.IsGenericMethodDefinition -and $_.GetGenericArguments().Count -eq 1 -and
  $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
} | Select-Object -First 1

function Wait-WinRtOperation($Operation, [type]$ResultType) {
  $task = $asTask.MakeGenericMethod($ResultType).Invoke($null, @($Operation))
  return $task.GetAwaiter().GetResult()
}

$project = Split-Path $PSScriptRoot -Parent
Push-Location $project
try {
  [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
  $manifest = node --input-type=module -e "import {YCT_LEVELS} from './src/yct-questions.js'; console.log(JSON.stringify(Object.values(YCT_LEVELS).flatMap(level => level.questions.filter(q => q.clip).map(({clip,transcript}) => ({clip,transcript})))))"
  if ($LASTEXITCODE -ne 0) { throw 'Could not read the YCT audio prompts.' }
  $clips = $manifest | ConvertFrom-Json
  $output = Join-Path $project 'public/audio/yct'
  New-Item -ItemType Directory -Path $output -Force | Out-Null

  $speaker = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::new()
  try {
    $voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices |
      Where-Object { $_.Language -eq 'zh-CN' -and $_.DisplayName -eq 'Microsoft Huihui' } | Select-Object -First 1
    if (!$voice) { throw 'Install the Microsoft Huihui Mandarin voice to generate YCT recordings.' }
    $speaker.Voice = $voice
    $speaker.Options.SpeakingRate = 0.85
    foreach ($clip in $clips) {
      if ($clip.clip -notmatch '^[1-4]-[1-5]$') { throw "Invalid YCT clip ID: $($clip.clip)" }
      $stream = Wait-WinRtOperation ($speaker.SynthesizeTextToStreamAsync($clip.transcript)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
      try {
        $reader = [Windows.Storage.Streams.DataReader]::new($stream.GetInputStreamAt(0))
        try {
          $length = Wait-WinRtOperation ($reader.LoadAsync([uint32]$stream.Size)) ([uint32])
          $bytes = [byte[]]::new($length)
          $reader.ReadBytes($bytes)
          if ($bytes.Length -lt 1000 -or [Text.Encoding]::ASCII.GetString($bytes,0,4) -ne 'RIFF') {
            throw "Invalid YCT recording: $($clip.clip)"
          }
          [IO.File]::WriteAllBytes((Join-Path $output ($clip.clip + '.wav')), $bytes)
        } finally { $reader.Dispose() }
      } finally { $stream.Dispose() }
    }
  } finally { $speaker.Dispose() }
  Write-Output "Generated $($clips.Count) Mandarin YCT recordings."
} finally { Pop-Location }
