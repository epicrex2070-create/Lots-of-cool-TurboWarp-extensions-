
class CoordinateDistance {
  constructor() {
    this.x = 0;
    this.y = 0;
  }

  getInfo() {
    return {
      id: 'coordinatedistance',
      name: 'Coordinate Distance',
      color1: '#4C97FF',
      color2: '#3373CC',
      blocks: [
        {
          opcode: 'calculate',
          blockType: Scratch.BlockType.COMMAND,
          text: 'Distance between [X1] [Y1] and [X2] [Y2]',
          arguments: {
            X1: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
            Y1: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
            X2: { type: Scratch.ArgumentType.NUMBER, defaultValue: 100 },
            Y2: { type: Scratch.ArgumentType.NUMBER, defaultValue: 100 }
          }
        },
        {
          opcode: 'getX',
          blockType: Scratch.BlockType.REPORTER,
          text: 'X'
        },
        {
          opcode: 'getY',
          blockType: Scratch.BlockType.REPORTER,
          text: 'Y'
        },
        {
          opcode: 'distance',
          blockType: Scratch.BlockType.REPORTER,
          text: 'Distance between [X1] [Y1] and [X2] [Y2]',
          arguments: {
            X1: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
            Y1: { type: Scratch.ArgumentType.NUMBER, defaultValue: 0 },
            X2: { type: Scratch.ArgumentType.NUMBER, defaultValue: 100 },
            Y2: { type: Scratch.ArgumentType.NUMBER, defaultValue: 100 }
          }
        }
      ]
    };
  }

  calculate(args) {
    this.x = Math.abs(Number(args.X2) - Number(args.X1));
    this.y = Math.abs(Number(args.Y2) - Number(args.Y1));
  }

  getX() {
    return this.x;
  }

  getY() {
    return this.y;
  }

  distance(args) {
    const dx = Number(args.X2) - Number(args.X1);
    const dy = Number(args.Y2) - Number(args.Y1);

    return Math.sqrt(dx * dx + dy * dy);
  }
}

Scratch.extensions.register(new CoordinateDistance());
