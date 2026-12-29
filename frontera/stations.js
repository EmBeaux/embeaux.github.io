const stations = [
  {key:'bio', names:['meet-matt','about'], title:'Meet Matt', label:'My family, my career and how I got into games'},
  {key:'hermes', names:['hermes-worker','hermes-review'], title:'Hermes', label:'A request through the swarm'},
  {key:'software-factory', names:['factory-plan','factory-app'], title:'Software Factory', label:'From a consultant’s brief to a working app'},
  {key:'bastion-one', names:['epicatlas','dependencies','bastion'], title:'Bastion One', label:'Tracing a multi-agent run'},
  {key:'frontera', names:[], title:'Frontera', label:'Gameplay and the engine behind it'},
]
const index={key:'projects',title:'Projects'}
export const stationFor = name=>name==='projects'?index:stations.find(s=>s.key===name||s.names.includes(name))
export const stationName = name=>stationFor(name)?.title
export default stations
