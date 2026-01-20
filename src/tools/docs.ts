import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

interface ClassDoc {
  name: string;
  description: string;
  header: string;
  methods: MethodDoc[];
  properties: PropertyDoc[];
  examples?: string[];
}

interface MethodDoc {
  name: string;
  signature: string;
  description: string;
  parameters?: { name: string; type: string; description: string }[];
  returnType?: string;
}

interface PropertyDoc {
  name: string;
  type: string;
  description: string;
}

let apiData: ClassDoc[] = [];

function loadApiData() {
  if (apiData.length > 0) return;
  
  try {
    const dataPath = join(__dirname, "../data/api.json");
    const raw = readFileSync(dataPath, "utf-8");
    apiData = JSON.parse(raw);
  } catch {
    // Fall back to built-in minimal data
    apiData = getBuiltinData();
  }
}

export async function searchClasses(query: string, limit: number = 10): Promise<ClassDoc[]> {
  loadApiData();
  
  const q = query.toLowerCase();
  const results = apiData.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q)
  );
  
  return results.slice(0, limit);
}

export async function getClassDocs(className: string): Promise<string | null> {
  loadApiData();
  
  const cls = apiData.find(
    (c) => c.name.toLowerCase() === className.toLowerCase()
  );
  
  if (!cls) return null;
  
  let doc = `# ${cls.name}\n\n`;
  doc += `**Header:** \`${cls.header}\`\n\n`;
  doc += `${cls.description}\n\n`;
  
  if (cls.methods.length > 0) {
    doc += `## Methods\n\n`;
    for (const m of cls.methods) {
      doc += `### ${m.name}\n`;
      doc += `\`\`\`cpp\n${m.signature}\n\`\`\`\n`;
      doc += `${m.description}\n\n`;
    }
  }
  
  if (cls.properties.length > 0) {
    doc += `## Properties\n\n`;
    for (const p of cls.properties) {
      doc += `- **${p.name}** (\`${p.type}\`): ${p.description}\n`;
    }
  }
  
  if (cls.examples && cls.examples.length > 0) {
    doc += `\n## Examples\n\n`;
    for (const ex of cls.examples) {
      doc += `\`\`\`cpp\n${ex}\n\`\`\`\n\n`;
    }
  }
  
  return doc;
}

function getBuiltinData(): ClassDoc[] {
  return [
    {
      name: "Edit",
      description: "The main document class representing a Tracktion project/session. Contains tracks, clips, plugins, and transport control.",
      header: "tracktion_engine/model/edit/tracktion_Edit.h",
      methods: [
        {
          name: "createSingleTrackEdit",
          signature: "static std::unique_ptr<Edit> createSingleTrackEdit(Engine&)",
          description: "Creates a new Edit with a single audio track.",
        },
        {
          name: "getTrackList",
          signature: "TrackList& getTrackList()",
          description: "Returns the list of all tracks in the edit.",
        },
        {
          name: "getTransport",
          signature: "TransportControl& getTransport()",
          description: "Returns the transport control for playback/recording.",
        },
        {
          name: "insertNewAudioTrack",
          signature: "AudioTrack* insertNewAudioTrack(TrackInsertPoint, SelectionManager*, bool addDefaultPlugins)",
          description: "Inserts a new audio track at the specified position.",
        },
      ],
      properties: [
        { name: "state", type: "juce::ValueTree", description: "The underlying ValueTree state for serialization." },
      ],
      examples: [
        `auto edit = te::Edit::createSingleTrackEdit(engine);
auto& transport = edit->getTransport();
transport.play(false);`,
      ],
    },
    {
      name: "AudioTrack",
      description: "A track that can contain audio and MIDI clips, and has a plugin chain.",
      header: "tracktion_engine/model/tracks/tracktion_AudioTrack.h",
      methods: [
        {
          name: "insertMIDIClip",
          signature: "MidiClip* insertMIDIClip(TimeRange, SelectionManager*)",
          description: "Inserts a new MIDI clip at the specified time range.",
        },
        {
          name: "insertWaveClip",
          signature: "WaveAudioClip* insertWaveClip(const String& name, const File&, ClipPosition, DeleteExistingClips)",
          description: "Inserts an audio clip from a file.",
        },
        {
          name: "getClips",
          signature: "const juce::Array<Clip*>& getClips() const",
          description: "Returns all clips on this track.",
        },
        {
          name: "getPlugins",
          signature: "PluginList& getPlugins()",
          description: "Returns the plugin chain for this track.",
        },
        {
          name: "getVolumePlugin",
          signature: "VolumeAndPanPlugin* getVolumePlugin()",
          description: "Returns the track's volume/pan plugin (may be nullptr).",
        },
      ],
      properties: [],
      examples: [
        `auto track = edit->insertNewAudioTrack(te::TrackInsertPoint::getEndOfTracks(*edit), nullptr, true);
track->setName("Lead Vocal");
auto midiClip = track->insertMIDIClip(te::TimeRange{0_tp, 8_tp}, nullptr);`,
      ],
    },
    {
      name: "TransportControl",
      description: "Controls playback, recording, and transport position.",
      header: "tracktion_engine/playback/tracktion_TransportControl.h",
      methods: [
        {
          name: "play",
          signature: "void play(bool justSendMMCIfEnabled)",
          description: "Starts playback.",
        },
        {
          name: "stop",
          signature: "void stop(bool discardRecordings, bool clearDevices)",
          description: "Stops playback/recording.",
        },
        {
          name: "record",
          signature: "void record(bool justSendMMCIfEnabled)",
          description: "Starts recording.",
        },
        {
          name: "setPosition",
          signature: "void setPosition(TimePosition)",
          description: "Sets the playhead position.",
        },
        {
          name: "getPosition",
          signature: "TimePosition getPosition() const",
          description: "Gets the current playhead position.",
        },
        {
          name: "isPlaying",
          signature: "bool isPlaying() const",
          description: "Returns true if currently playing.",
        },
        {
          name: "isRecording",
          signature: "bool isRecording() const",
          description: "Returns true if currently recording.",
        },
      ],
      properties: [],
      examples: [
        `auto& transport = edit->getTransport();
transport.setPosition(te::TimePosition::fromSeconds(10.0));
transport.play(false);`,
      ],
    },
    {
      name: "Plugin",
      description: "Base class for all plugins (effects, instruments, etc.).",
      header: "tracktion_engine/plugins/tracktion_Plugin.h",
      methods: [
        {
          name: "getName",
          signature: "virtual String getName() const",
          description: "Returns the plugin name.",
        },
        {
          name: "isEnabled",
          signature: "bool isEnabled() const",
          description: "Returns true if the plugin is enabled.",
        },
        {
          name: "setEnabled",
          signature: "void setEnabled(bool)",
          description: "Enables or disables the plugin.",
        },
        {
          name: "getAutomatableParameters",
          signature: "Array<AutomatableParameter*> getAutomatableParameters()",
          description: "Returns all automatable parameters.",
        },
      ],
      properties: [],
      examples: [
        `for (auto plugin : track->getPlugins()) {
    DBG("Plugin: " + plugin->getName());
    for (auto param : plugin->getAutomatableParameters()) {
        DBG("  Param: " + param->getParameterName());
    }
}`,
      ],
    },
    {
      name: "MidiClip",
      description: "A clip containing MIDI note and controller data.",
      header: "tracktion_engine/model/clips/tracktion_MidiClip.h",
      methods: [
        {
          name: "getSequence",
          signature: "MidiList& getSequence()",
          description: "Returns the MIDI sequence for editing notes.",
        },
      ],
      properties: [],
      examples: [
        `if (auto midiClip = dynamic_cast<te::MidiClip*>(clip)) {
    auto& sequence = midiClip->getSequence();
    sequence.addNote(60, 0.0, 1.0, 100, 0, nullptr);
}`,
      ],
    },
  ];
}
