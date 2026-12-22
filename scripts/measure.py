"""measure.py <trace>: render passes per frame and GPU time from an xctrace recording."""
import statistics
import subprocess
import sys
import xml.etree.ElementTree as ET


def table(trace, schema):
    xpath = f'/trace-toc/run[@number="1"]/data/table[@schema="{schema}"]'
    xml = subprocess.run(['xcrun', 'xctrace', 'export', '--input', trace, '--xpath', xpath],
                         check=True, capture_output=True).stdout
    root = ET.fromstring(xml)
    ids = {e.get('id'): e for e in root.iter() if e.get('id')}
    names = [e.text for e in root.iter('mnemonic')]
    return [{n: ids[c.get('ref')] if c.get('ref') else c for n, c in zip(names, row)} for row in root.iter('row')]


frames = table(sys.argv[1], 'coreanimation-server-interval')
gpu = table(sys.argv[1], 'metal-gpu-state-intervals')
starts = [int(f['start'].text) for f in frames]
seconds = (max(starts) - min(starts)) / 1e9
passes = statistics.median(int(f['render-count'].text) for f in frames)
active = sum(int(g['duration'].text) for g in gpu if g['state'].get('fmt') == 'Active') / 1e6
print(f'{len(frames)} frames, {passes:g} render passes per frame, GPU active {active / seconds:.0f} ms per second')
