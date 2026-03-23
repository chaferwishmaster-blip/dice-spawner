// Dice Spawner Module for FoundryVTT v12
// Interacts with Dice So Nice to spawn static, persistent 3D dice

Hooks.on('getSceneControlButtons', controls => {
  const tokenControls = controls.find(c => c.name === 'token');
  if (tokenControls) {
    tokenControls.tools.push({
      name: 'spawn-die',
      title: 'Spawn Static Die',
      icon: 'fas fa-dice-d20',
      button: true,
      onClick: () => spawnDie()
    });
    tokenControls.tools.push({
      name: 'remove-dice',
      title: 'Remove Spawned Dice',
      icon: 'fas fa-trash',
      button: true,
      onClick: () => removeSpawnedDice()
    });
  }
});

function spawnDie() {
  if (!game.dice3d) {
    ui.notifications.warn("Dice So Nice is not active.");
    return;
  }

  // Create the die using DSN's factory
  const die = game.dice3d.factory.createDie('d20', { result: 1 });

  // Make it static (no physics)
  die.isStatic = true;

  // Position at center (adjust as needed)
  die.mesh.position.set(0, 0, 0);

  // Add to DSN's 3D scene
  game.dice3d.box.scene.add(die.mesh);

  // Add to dice array
  game.dice3d.box.dice.push(die);

  // Make persistent by setting a far future timestamp
  die.timestamp = Date.now() + 999999999999;

  // Store reference for potential removal
  if (!game.modules.get('dice-spawner').spawnedDice) {
    game.modules.get('dice-spawner').spawnedDice = [];
  }
  game.modules.get('dice-spawner').spawnedDice.push(die);

  // Synchronize across clients
  game.socket.emit('module.dice-spawner', {
    action: 'spawnDie',
    data: {
      type: 'd20',
      result: 1,
      position: { x: 0, y: 0, z: 0 }
    }
  });
}

Hooks.on('ready', () => {
  game.socket.on('module.dice-spawner', data => {
    if (data.action === 'spawnDie') {
      spawnDieSync(data.data);
    } else if (data.action === 'removeDice') {
      removeSpawnedDiceSync();
    }
  });
});

function spawnDieSync(data) {
  const die = game.dice3d.factory.createDie(data.type, { result: data.result });
  die.isStatic = true;
  die.mesh.position.set(data.position.x, data.position.y, data.position.z);
  game.dice3d.box.scene.add(die.mesh);
  game.dice3d.box.dice.push(die);
  die.timestamp = Date.now() + 999999999999;
  if (!game.modules.get('dice-spawner').spawnedDice) {
    game.modules.get('dice-spawner').spawnedDice = [];
  }
  game.modules.get('dice-spawner').spawnedDice.push(die);
}

function removeSpawnedDice() {
  const spawned = game.modules.get('dice-spawner').spawnedDice || [];
  spawned.forEach(die => {
    game.dice3d.box.scene.remove(die.mesh);
    const index = game.dice3d.box.dice.indexOf(die);
    if (index > -1) game.dice3d.box.dice.splice(index, 1);
  });
  game.modules.get('dice-spawner').spawnedDice = [];
  game.socket.emit('module.dice-spawner', { action: 'removeDice' });
}

function removeSpawnedDiceSync() {
  const spawned = game.modules.get('dice-spawner').spawnedDice || [];
  spawned.forEach(die => {
    game.dice3d.box.scene.remove(die.mesh);
    const index = game.dice3d.box.dice.indexOf(die);
    if (index > -1) game.dice3d.box.dice.splice(index, 1);
  });
  game.modules.get('dice-spawner').spawnedDice = [];
}